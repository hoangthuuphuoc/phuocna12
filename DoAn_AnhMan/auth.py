"""
Authentication module cho TestEstimate Pro.

Xử lý JWT token, password hashing, và decorator bảo vệ endpoint.
"""

import os
from datetime import datetime, timedelta, timezone
from functools import wraps
from typing import Any, Dict, Optional

import jwt
from flask import jsonify, request

# ---------------------------------------------------------------------------
# Cấu hình
# ---------------------------------------------------------------------------

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")
TOKEN_EXPIRY_HOURS = int(os.getenv("TOKEN_EXPIRY_HOURS", "24"))
ALGORITHM = "HS256"


# ---------------------------------------------------------------------------
# Token helpers
# ---------------------------------------------------------------------------

def create_token(user: Dict[str, Any]) -> str:
    """Tạo JWT token từ thông tin user."""
    payload = {
        "sub": str(user["id"]),
        "username": user["username"],
        "role": user["role"],
        "display_name": user.get("display_name", user["username"]),
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_EXPIRY_HOURS),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def verify_token(token: str) -> Optional[Dict[str, Any]]:
    """Giải mã và xác minh JWT token. Trả về payload hoặc None."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


def get_token_from_request() -> Optional[str]:
    """Lấy token từ header Authorization: Bearer <token>."""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:]
    return None


# ---------------------------------------------------------------------------
# Decorators
# ---------------------------------------------------------------------------

def require_auth(f):
    """Decorator bảo vệ endpoint — yêu cầu JWT hợp lệ.

    Inject `current_user` dict vào kwargs của hàm được bảo vệ.
    """
    @wraps(f)
    def decorated(*args, **kwargs):
        token = get_token_from_request()
        if not token:
            return jsonify({"error": "Thiếu token xác thực"}), 401

        payload = verify_token(token)
        if not payload:
            return jsonify({"error": "Token không hợp lệ hoặc đã hết hạn"}), 401

        kwargs["current_user"] = {
            "id": int(payload["sub"]),
            "username": payload["username"],
            "role": payload["role"],
            "display_name": payload.get("display_name", ""),
        }
        return f(*args, **kwargs)
    return decorated


def require_admin(f):
    """Decorator yêu cầu role admin."""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = get_token_from_request()
        if not token:
            return jsonify({"error": "Thiếu token xác thực"}), 401

        payload = verify_token(token)
        if not payload:
            return jsonify({"error": "Token không hợp lệ hoặc đã hết hạn"}), 401

        if payload.get("role") != "admin":
            return jsonify({"error": "Không có quyền truy cập. Chỉ admin mới được phép."}), 403

        kwargs["current_user"] = {
            "id": int(payload["sub"]),
            "username": payload["username"],
            "role": payload["role"],
            "display_name": payload.get("display_name", ""),
        }
        return f(*args, **kwargs)
    return decorated
