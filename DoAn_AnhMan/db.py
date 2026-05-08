"""
Database manager cho TestEstimate Pro.

Hỗ trợ PostgreSQL (production) và SQLite (local dev).
Tự động tạo bảng và seed tài khoản admin khi chạy lần đầu.
"""

import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import bcrypt

# ---------------------------------------------------------------------------
# Cấu hình
# ---------------------------------------------------------------------------

DATABASE_URL = os.getenv("DATABASE_URL", "")
_USE_POSTGRES = DATABASE_URL.startswith("postgres")

if _USE_POSTGRES:
    try:
        import psycopg2
        import psycopg2.extras
    except ImportError:
        raise ImportError(
            "psycopg2-binary chưa được cài. Chạy: pip install psycopg2-binary"
        )

# Đường dẫn SQLite mặc định cho dev
SQLITE_PATH = os.getenv("SQLITE_PATH", str(Path(__file__).parent / "testestimate.db"))

# ---------------------------------------------------------------------------
# Connection helpers
# ---------------------------------------------------------------------------

def _get_pg_connection():
    """Tạo connection PostgreSQL."""
    conn = psycopg2.connect(DATABASE_URL)
    conn.autocommit = False
    return conn


def _get_sqlite_connection():
    """Tạo connection SQLite với WAL mode cho concurrent reads."""
    conn = sqlite3.connect(SQLITE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


@contextmanager
def get_connection():
    """Context manager trả về database connection."""
    conn = _get_pg_connection() if _USE_POSTGRES else _get_sqlite_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _placeholder(index: int = 0) -> str:
    """Trả về placeholder phù hợp: %s (PG) hoặc ? (SQLite)."""
    return "%s" if _USE_POSTGRES else "?"


def _ph(count: int = 1) -> str:
    """Tạo chuỗi placeholders, ví dụ _ph(3) → '%s, %s, %s' hoặc '?, ?, ?'."""
    p = "%s" if _USE_POSTGRES else "?"
    return ", ".join([p] * count)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# Schema
# ---------------------------------------------------------------------------

_SCHEMA_PG = """
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    display_name VARCHAR(200),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS projects (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    project_name VARCHAR(300) NOT NULL,
    project_type VARCHAR(100) DEFAULT 'Software Testing',
    created_date DATE DEFAULT CURRENT_DATE,
    status VARCHAR(50) DEFAULT 'Estimated',
    estimated_test_cases INTEGER,
    estimated_effort_person_days REAL,
    estimated_duration_days INTEGER,
    recommended_team_size INTEGER,
    input_params TEXT,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);
"""

_SCHEMA_SQLITE = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    display_name TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id),
    project_name TEXT NOT NULL,
    project_type TEXT DEFAULT 'Software Testing',
    created_date TEXT DEFAULT (date('now')),
    status TEXT DEFAULT 'Estimated',
    estimated_test_cases INTEGER,
    estimated_effort_person_days REAL,
    estimated_duration_days INTEGER,
    recommended_team_size INTEGER,
    input_params TEXT,
    deleted_at TEXT DEFAULT NULL
);
"""


def init_db():
    """Tạo bảng và seed dữ liệu mặc định."""
    with get_connection() as conn:
        cur = conn.cursor()
        schema = _SCHEMA_PG if _USE_POSTGRES else _SCHEMA_SQLITE
        for statement in schema.strip().split(";"):
            statement = statement.strip()
            if statement:
                cur.execute(statement)

    # Seed admin mặc định nếu chưa có user nào
    if count_users() == 0:
        default_password = os.getenv("DEFAULT_ADMIN_PASSWORD", "admin123")
        create_user("admin", default_password, role="admin", display_name="Administrator")
        print("[DB] Default admin account created: admin / admin123")


# ---------------------------------------------------------------------------
# Users CRUD
# ---------------------------------------------------------------------------

def _hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def _verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))


def create_user(
    username: str,
    password: str,
    role: str = "user",
    display_name: Optional[str] = None,
) -> int:
    """Tạo user mới, trả về id."""
    pw_hash = _hash_password(password)
    display = display_name or username
    with get_connection() as conn:
        cur = conn.cursor()
        if _USE_POSTGRES:
            cur.execute(
                "INSERT INTO users (username, password_hash, role, display_name) "
                "VALUES (%s, %s, %s, %s) RETURNING id",
                (username, pw_hash, role, display),
            )
            return cur.fetchone()[0]
        else:
            cur.execute(
                "INSERT INTO users (username, password_hash, role, display_name) "
                "VALUES (?, ?, ?, ?)",
                (username, pw_hash, role, display),
            )
            return cur.lastrowid


def authenticate_user(username: str, password: str) -> Optional[Dict[str, Any]]:
    """Xác thực user, trả về dict user info hoặc None."""
    with get_connection() as conn:
        cur = conn.cursor()
        p = _placeholder()
        cur.execute(
            f"SELECT id, username, password_hash, role, display_name FROM users WHERE username = {p}",
            (username,),
        )
        row = cur.fetchone()

    if not row:
        return None

    if _USE_POSTGRES:
        user_id, uname, pw_hash, role, display = row
    else:
        user_id, uname, pw_hash, role, display = (
            row["id"], row["username"], row["password_hash"],
            row["role"], row["display_name"],
        )

    if not _verify_password(password, pw_hash):
        return None

    return {
        "id": user_id,
        "username": uname,
        "role": role,
        "display_name": display,
    }


def get_all_users() -> List[Dict[str, Any]]:
    """Lấy danh sách tất cả users (không trả password)."""
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute("SELECT id, username, role, display_name, created_at FROM users ORDER BY id")
        rows = cur.fetchall()

    if _USE_POSTGRES:
        return [
            {"id": r[0], "username": r[1], "role": r[2],
             "display_name": r[3], "created_at": str(r[4])}
            for r in rows
        ]
    return [dict(r) for r in rows]


def count_users() -> int:
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) FROM users")
        row = cur.fetchone()
        return row[0] if _USE_POSTGRES else row["COUNT(*)"]


def delete_user(user_id: int) -> bool:
    """Xoá user. Trả về True nếu xoá thành công."""
    with get_connection() as conn:
        cur = conn.cursor()
        p = _placeholder()
        cur.execute(f"DELETE FROM users WHERE id = {p} AND role != 'admin'", (user_id,))
        return cur.rowcount > 0


# ---------------------------------------------------------------------------
# Projects CRUD
# ---------------------------------------------------------------------------

def create_project(
    user_id: int,
    project_name: str,
    prediction: Dict[str, Any],
    input_params: Optional[Dict[str, Any]] = None,
) -> int:
    """Lưu kết quả estimation thành project, trả về id."""
    params_json = json.dumps(input_params) if input_params else None
    with get_connection() as conn:
        cur = conn.cursor()
        if _USE_POSTGRES:
            cur.execute(
                "INSERT INTO projects "
                "(user_id, project_name, estimated_test_cases, "
                "estimated_effort_person_days, estimated_duration_days, "
                "recommended_team_size, input_params) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING id",
                (
                    user_id, project_name,
                    prediction.get("estimated_test_cases"),
                    prediction.get("estimated_effort_person_days"),
                    prediction.get("estimated_duration_days"),
                    prediction.get("recommended_team_size"),
                    params_json,
                ),
            )
            return cur.fetchone()[0]
        else:
            cur.execute(
                "INSERT INTO projects "
                "(user_id, project_name, estimated_test_cases, "
                "estimated_effort_person_days, estimated_duration_days, "
                "recommended_team_size, input_params) "
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                (
                    user_id, project_name,
                    prediction.get("estimated_test_cases"),
                    prediction.get("estimated_effort_person_days"),
                    prediction.get("estimated_duration_days"),
                    prediction.get("recommended_team_size"),
                    params_json,
                ),
            )
            return cur.lastrowid


def get_projects(
    page: int = 1,
    per_page: int = 20,
    search: str = "",
    status: str = "",
    include_deleted: bool = False,
) -> Dict[str, Any]:
    """Lấy danh sách projects với phân trang, search, filter."""
    conditions = []
    params = []
    p = _placeholder()

    if not include_deleted:
        conditions.append("deleted_at IS NULL")
    if search:
        conditions.append(f"project_name LIKE {p}")
        params.append(f"%{search}%")
    if status:
        conditions.append(f"status = {p}")
        params.append(status)

    where = "WHERE " + " AND ".join(conditions) if conditions else ""

    with get_connection() as conn:
        cur = conn.cursor()

        # Đếm tổng
        cur.execute(f"SELECT COUNT(*) FROM projects {where}", params)
        row = cur.fetchone()
        total = row[0] if _USE_POSTGRES else row["COUNT(*)"]

        # Lấy dữ liệu phân trang
        offset = (page - 1) * per_page
        cur.execute(
            f"SELECT id, project_name, project_type, created_date, status, "
            f"estimated_test_cases, estimated_effort_person_days, "
            f"estimated_duration_days, recommended_team_size, input_params "
            f"FROM projects {where} "
            f"ORDER BY id DESC "
            f"LIMIT {p} OFFSET {p}",
            params + [per_page, offset],
        )
        rows = cur.fetchall()

    if _USE_POSTGRES:
        projects = [
            {
                "id": r[0], "project_name": r[1], "project_type": r[2],
                "created_date": str(r[3]) if r[3] else None, "status": r[4],
                "estimated_test_cases": r[5],
                "estimated_effort_person_days": r[6],
                "estimated_duration_days": r[7],
                "recommended_team_size": r[8],
                "input_params": json.loads(r[9]) if r[9] else None,
            }
            for r in rows
        ]
    else:
        projects = []
        for r in rows:
            d = dict(r)
            if d.get("input_params"):
                d["input_params"] = json.loads(d["input_params"])
            projects.append(d)

    return {
        "projects": projects,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": max(1, -(-total // per_page)),  # ceil division
    }


def get_project_by_id(project_id: int) -> Optional[Dict[str, Any]]:
    """Lấy 1 project theo id."""
    with get_connection() as conn:
        cur = conn.cursor()
        p = _placeholder()
        cur.execute(
            f"SELECT id, project_name, project_type, created_date, status, "
            f"estimated_test_cases, estimated_effort_person_days, "
            f"estimated_duration_days, recommended_team_size, input_params, deleted_at "
            f"FROM projects WHERE id = {p}",
            (project_id,),
        )
        row = cur.fetchone()

    if not row:
        return None

    if _USE_POSTGRES:
        return {
            "id": row[0], "project_name": row[1], "project_type": row[2],
            "created_date": str(row[3]) if row[3] else None, "status": row[4],
            "estimated_test_cases": row[5],
            "estimated_effort_person_days": row[6],
            "estimated_duration_days": row[7],
            "recommended_team_size": row[8],
            "input_params": json.loads(row[9]) if row[9] else None,
            "deleted_at": str(row[10]) if row[10] else None,
        }
    d = dict(row)
    if d.get("input_params"):
        d["input_params"] = json.loads(d["input_params"])
    return d


def update_project_status(project_id: int, status: str) -> bool:
    """Cập nhật trạng thái project."""
    valid_statuses = {"Estimated", "Planning", "In Progress", "Completed", "Cancelled"}
    if status not in valid_statuses:
        raise ValueError(f"Trạng thái không hợp lệ. Chấp nhận: {valid_statuses}")

    with get_connection() as conn:
        cur = conn.cursor()
        p = _placeholder()
        cur.execute(
            f"UPDATE projects SET status = {p} WHERE id = {p} AND deleted_at IS NULL",
            (status, project_id),
        )
        return cur.rowcount > 0


def soft_delete_project(project_id: int) -> bool:
    """Soft delete — đánh dấu deleted_at, không xoá thật."""
    with get_connection() as conn:
        cur = conn.cursor()
        p = _placeholder()
        now = _now_iso()
        cur.execute(
            f"UPDATE projects SET deleted_at = {p} WHERE id = {p} AND deleted_at IS NULL",
            (now, project_id),
        )
        return cur.rowcount > 0


def restore_project(project_id: int) -> bool:
    """Khôi phục project đã soft delete."""
    with get_connection() as conn:
        cur = conn.cursor()
        p = _placeholder()
        cur.execute(
            f"UPDATE projects SET deleted_at = NULL WHERE id = {p} AND deleted_at IS NOT NULL",
            (project_id,),
        )
        return cur.rowcount > 0


def get_project_stats() -> Dict[str, Any]:
    """Thống kê tổng quan cho Dashboard."""
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute(
            "SELECT COUNT(*) FROM projects WHERE deleted_at IS NULL"
        )
        row = cur.fetchone()
        total = row[0] if _USE_POSTGRES else row["COUNT(*)"]

        cur.execute(
            "SELECT status, COUNT(*) as cnt FROM projects "
            "WHERE deleted_at IS NULL GROUP BY status"
        )
        rows = cur.fetchall()

    if _USE_POSTGRES:
        by_status = {r[0]: r[1] for r in rows}
    else:
        by_status = {r["status"]: r["cnt"] for r in rows}

    return {
        "total_projects": total,
        "estimated_count": by_status.get("Estimated", 0),
        "completed_count": by_status.get("Completed", 0),
        "in_progress_count": by_status.get("In Progress", 0),
        "planning_count": by_status.get("Planning", 0),
    }


def get_recent_projects(limit: int = 5) -> List[Dict[str, Any]]:
    """Lấy N project gần nhất."""
    with get_connection() as conn:
        cur = conn.cursor()
        p = _placeholder()
        cur.execute(
            f"SELECT id, project_name, project_type, created_date, status, "
            f"estimated_test_cases, estimated_effort_person_days, "
            f"estimated_duration_days, recommended_team_size "
            f"FROM projects WHERE deleted_at IS NULL "
            f"ORDER BY id DESC LIMIT {p}",
            (limit,),
        )
        rows = cur.fetchall()

    if _USE_POSTGRES:
        return [
            {
                "id": r[0], "project_name": r[1], "project_type": r[2],
                "created_date": str(r[3]) if r[3] else None, "status": r[4],
                "estimated_test_cases": r[5],
                "estimated_effort_person_days": r[6],
                "estimated_duration_days": r[7],
                "recommended_team_size": r[8],
            }
            for r in rows
        ]
    return [dict(r) for r in rows]
