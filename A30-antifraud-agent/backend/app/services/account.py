# -*- coding: utf-8 -*-
import base64
import json
import secrets
from datetime import datetime, timedelta
from urllib.parse import urlencode
from urllib.request import urlopen

from app.exceptions import ApiError
from app.db import get_db
from app.config import WECHAT_APPID, WECHAT_SECRET


SESSION_TTL_DAYS = 30


def _mask_phone(phone: str | None):
    if not phone:
        return None
    if len(phone) < 7:
        return phone
    return f"{phone[:3]}****{phone[-4:]}"


def _serialize_user(row):
    return {
        "id": row["id"],
        "display_name": row["display_name"],
        "avatar_url": row["avatar_url"],
        "phone": row["phone"],
        "phone_masked": _mask_phone(row["phone"]),
        "auth_provider": row["auth_provider"],
        "guest_id": row["guest_id"],
        "wechat_openid": row["wechat_openid"],
        "wechat_unionid": row["wechat_unionid"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def create_guest_user(device_id: str | None = None, display_name: str | None = None):
    guest_id = device_id or secrets.token_hex(8)
    fallback_name = f"访客{guest_id[:6]}"
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO account_users (display_name, auth_provider, guest_id)
        VALUES (?, 'guest', ?)
        """,
        (display_name or fallback_name, guest_id),
    )
    user_id = cursor.lastrowid
    conn.commit()
    cursor.execute("SELECT * FROM account_users WHERE id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    return _serialize_user(row)


def create_session(account_user_id: int, auth_provider: str):
    token = secrets.token_urlsafe(32)
    expires_at = (datetime.utcnow() + timedelta(days=SESSION_TTL_DAYS)).isoformat()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO auth_sessions (token, account_user_id, auth_provider, expires_at)
        VALUES (?, ?, ?, ?)
        """,
        (token, account_user_id, auth_provider, expires_at),
    )
    conn.commit()
    conn.close()
    return token, expires_at


def get_user_by_token(token: str):
    print(f"[AUTH] lookup token prefix={token[:12] if token else ''}")
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT u.*
        FROM auth_sessions s
        JOIN account_users u ON u.id = s.account_user_id
        WHERE s.token = ?
        LIMIT 1
        """,
        (token,),
    )
    row = cursor.fetchone()
    conn.close()
    print(f"[AUTH] lookup hit={bool(row)}")
    if not row:
        return None
    return _serialize_user(row)


def logout_session(token: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM auth_sessions WHERE token = ?", (token,))
    conn.commit()
    deleted = cursor.rowcount > 0
    conn.close()
    return deleted


def require_account_user(authorization: str | None):
    print(f"[AUTH] authorization header={authorization!r}")
    if not authorization:
        raise ApiError(status_code=401, message='authorization required')
    scheme, _, token = authorization.partition(' ')
    print(f"[AUTH] scheme={scheme!r} token_prefix={token[:12] if token else ''}")
    if scheme.lower() != 'bearer' or not token:
        raise ApiError(status_code=401, message='invalid authorization header')
    user = get_user_by_token(token)
    if not user:
        raise ApiError(status_code=401, message='session expired')
    return user


def update_account(account_user_id: int, display_name: str, avatar_url: str | None = None):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """
        UPDATE account_users
        SET display_name = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        """,
        (display_name, avatar_url, account_user_id),
    )
    conn.commit()
    cursor.execute("SELECT * FROM account_users WHERE id = ?", (account_user_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        raise ApiError(status_code=404, message="account user not found")
    return _serialize_user(row)


def _wechat_request(code: str):
    appid = WECHAT_APPID or ''
    secret = WECHAT_SECRET or ''
    if not appid or not secret:
        raise ApiError(status_code=400, message='wechat appid/secret not configured')
    query = urlencode({
        'appid': appid,
        'secret': secret,
        'js_code': code,
        'grant_type': 'authorization_code',
    })
    with urlopen(f'https://api.weixin.qq.com/sns/jscode2session?{query}', timeout=10) as response:
        payload = json.loads(response.read().decode('utf-8'))
    if payload.get('errcode'):
        raise ApiError(status_code=400, message=payload.get('errmsg', 'wechat login failed'), data=payload)
    return payload


def login_with_wechat(code: str, display_name: str | None = None, avatar_url: str | None = None):
    payload = _wechat_request(code)
    openid = payload.get('openid')
    unionid = payload.get('unionid')
    if not openid:
        raise ApiError(status_code=400, message='wechat openid missing')

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM account_users WHERE wechat_openid = ? LIMIT 1", (openid,))
    row = cursor.fetchone()

    if row:
        cursor.execute(
            """
            UPDATE account_users
            SET display_name = ?, avatar_url = ?, wechat_unionid = COALESCE(?, wechat_unionid), updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (display_name or row['display_name'], avatar_url or row['avatar_url'], unionid, row['id']),
        )
        conn.commit()
        cursor.execute("SELECT * FROM account_users WHERE id = ?", (row['id'],))
        result_row = cursor.fetchone()
    else:
        cursor.execute(
            """
            INSERT INTO account_users (display_name, avatar_url, auth_provider, wechat_openid, wechat_unionid)
            VALUES (?, ?, 'wechat', ?, ?)
            """,
            (display_name or '微信用户', avatar_url, openid, unionid),
        )
        user_id = cursor.lastrowid
        conn.commit()
        cursor.execute("SELECT * FROM account_users WHERE id = ?", (user_id,))
        result_row = cursor.fetchone()

    conn.close()
    return _serialize_user(result_row)


def bind_wechat_phone(account_user_id: int, code: str):
    payload = _wechat_request(code)
    phone_info = payload.get('phone_info')

    if not isinstance(phone_info, dict):
        raise ApiError(status_code=400, message='wechat phone_info missing', data=payload)

    phone_number = phone_info.get('phoneNumber') or phone_info.get('purePhoneNumber')
    if not phone_number:
        raise ApiError(status_code=400, message='wechat phone number missing', data=payload)

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """
        UPDATE account_users
        SET phone = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        """,
        (phone_number, account_user_id),
    )
    conn.commit()
    cursor.execute("SELECT * FROM account_users WHERE id = ?", (account_user_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise ApiError(status_code=404, message='account user not found')

    return _serialize_user(row)
