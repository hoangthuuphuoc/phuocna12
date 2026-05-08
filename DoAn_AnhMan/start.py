"""
Production startup script cho TestEstimate Pro.

Tự động:
1. Khởi tạo database (tạo bảng, seed admin)
2. Build frontend nếu chưa có
3. Chạy server production (gunicorn trên Linux, waitress trên Windows)
"""

import os
import subprocess
import sys
from pathlib import Path

from dotenv import load_dotenv

# Fix Unicode encoding on Windows console
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

load_dotenv()


def check_frontend_build():
    """Kiểm tra và build frontend nếu cần."""
    static_dir = Path("static")
    index_file = static_dir / "index.html"

    if index_file.exists():
        print("[✓] Frontend build đã tồn tại")
        return

    frontend_dir = Path("frontend")
    if not frontend_dir.exists():
        print("[!] Thư mục frontend/ không tìm thấy, bỏ qua build")
        return

    print("[→] Building frontend...")

    # Install dependencies nếu chưa có
    node_modules = frontend_dir / "node_modules"
    if not node_modules.exists():
        print("  → npm install...")
        subprocess.run(
            ["npm", "install"],
            cwd=str(frontend_dir),
            check=True,
            shell=True,
        )

    # Build
    print("  → npm run build...")
    subprocess.run(
        ["npm", "run", "build"],
        cwd=str(frontend_dir),
        check=True,
        shell=True,
    )
    print("[✓] Frontend build hoàn tất")


def start_server():
    """Chạy production server."""
    port = os.getenv("PORT", "5000")

    if sys.platform == "win32":
        # Windows: dùng waitress
        try:
            from waitress import serve
            from api_server import app
            print(f"[✓] Starting Waitress server on port {port}")
            serve(app, host="0.0.0.0", port=int(port))
        except ImportError:
            print("[!] waitress chưa cài. Dùng Flask dev server thay thế.")
            from api_server import app
            app.run(host="0.0.0.0", port=int(port), debug=False)
    else:
        # Linux/Mac: dùng gunicorn
        workers = os.getenv("GUNICORN_WORKERS", "4")
        print(f"[✓] Starting Gunicorn server on port {port} ({workers} workers)")
        subprocess.run(
            [
                "gunicorn",
                "api_server:app",
                "--bind", f"0.0.0.0:{port}",
                "--workers", workers,
                "--timeout", "120",
                "--access-logfile", "-",
            ],
            check=True,
        )


if __name__ == "__main__":
    print("=" * 50)
    print("  TestEstimate Pro — Production Start")
    print("=" * 50)

    # 1. Build frontend
    check_frontend_build()

    # 2. Init database (tự động khi import api_server)
    print("[→] Khởi tạo database...")
    import db
    db.init_db()
    print("[✓] Database sẵn sàng")

    # 3. Start server
    start_server()
