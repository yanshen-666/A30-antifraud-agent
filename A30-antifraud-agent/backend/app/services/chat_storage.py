# -*- coding: utf-8 -*-
from app.exceptions import ApiError
from app.db import get_db
import json
import re


TITLE_STOP_WORDS = {
    '请', '帮我', '帮忙', '我想', '我这边', '这个', '这个是', '这是', '一个', '一下', '看看', '分析', '判断',
    '是否', '是不是', '怎么', '为什么', '还有', '关于', '一下子', '一下啊', '内容', '消息', '记录', '对话', '聊天'
}


def _normalize_title_source(content: str) -> str:
    text = re.sub(r'\s+', ' ', content).strip()
    text = re.sub(r'^[\[\(（【].*?[\]\)）】]\s*', '', text)
    return text



def _generate_session_title(content: str) -> str:
    text = _normalize_title_source(content)
    if not text:
        return '新对话'

    for separator in ['，', '。', '！', '？', ',', '.', '!', '?', '\n']:
        if separator in text:
            text = text.split(separator, 1)[0].strip()
            break

    for prefix in ['帮我分析', '帮我看看', '请帮我分析', '请帮我看看', '帮忙分析', '分析一下', '看一下', '帮我判断', '请判断一下']:
        if text.startswith(prefix):
            text = text[len(prefix):].strip()
            break

    parts = [part for part in re.split(r'[、\s]+', text) if part and part not in TITLE_STOP_WORDS]
    if parts:
        compact = ''.join(parts)
        if 6 <= len(compact) <= 18:
            return compact

    if len(text) > 18:
        return text[:18] + '...'
    return text or '新对话'


def create_session(account_user_id: int, title: str = "新对话"):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO chat_sessions (account_user_id, user_id, title)
        VALUES (?, ?, ?)
    """, (account_user_id, str(account_user_id), title))
    session_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return session_id


def get_user_sessions(account_user_id: int):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM chat_sessions
        WHERE account_user_id = ?
        ORDER BY updated_at DESC
    """, (account_user_id,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]


def delete_session(session_id: int, account_user_id: int):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM chat_sessions WHERE id = ? AND account_user_id = ?", (session_id, account_user_id))
    if not cursor.fetchone():
        conn.close()
        raise ApiError(status_code=404, message="chat session not found")
    cursor.execute("DELETE FROM chat_messages WHERE session_id = ?", (session_id,))
    cursor.execute("DELETE FROM chat_sessions WHERE id = ? AND account_user_id = ?", (session_id, account_user_id))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


def clear_session_messages(session_id: int, account_user_id: int):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM chat_sessions WHERE id = ? AND account_user_id = ?", (session_id, account_user_id))
    if not cursor.fetchone():
        conn.close()
        raise ApiError(status_code=404, message="chat session not found")
    cursor.execute("DELETE FROM chat_messages WHERE session_id = ?", (session_id,))
    cursor.execute("UPDATE chat_sessions SET updated_at = CURRENT_TIMESTAMP WHERE id = ?", (session_id,))
    cleared = cursor.rowcount >= 0
    conn.commit()
    conn.close()
    return cleared


def save_message(session_id: int, role: str, content: str, message_type: str = 'text',
                 file_name: str = None, file_url: str = None, metadata: dict = None,
                 account_user_id: int | None = None):
    conn = get_db()
    cursor = conn.cursor()

    if account_user_id is None:
        cursor.execute("SELECT id FROM chat_sessions WHERE id = ?", (session_id,))
    else:
        cursor.execute("SELECT id FROM chat_sessions WHERE id = ? AND account_user_id = ?", (session_id, account_user_id))
    session_exists = cursor.fetchone()
    if not session_exists:
        conn.close()
        raise ApiError(status_code=404, message="chat session not found")

    cursor.execute("SELECT COUNT(*) FROM chat_messages WHERE session_id = ?", (session_id,))
    count = cursor.fetchone()[0]

    cursor.execute("""
        INSERT INTO chat_messages (session_id, role, content, message_type, file_name, file_url, metadata)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (session_id, role, content, message_type, file_name, file_url, json.dumps(metadata) if metadata else None))

    if count == 0 and role == 'user':
        title = _generate_session_title(content)
        cursor.execute("UPDATE chat_sessions SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", (title, session_id))
    else:
        cursor.execute("UPDATE chat_sessions SET updated_at = CURRENT_TIMESTAMP WHERE id = ?", (session_id,))

    conn.commit()
    conn.close()


def get_session_messages(session_id: int, account_user_id: int | None = None):
    conn = get_db()
    cursor = conn.cursor()
    if account_user_id is None:
        cursor.execute("SELECT id FROM chat_sessions WHERE id = ?", (session_id,))
    else:
        cursor.execute("SELECT id FROM chat_sessions WHERE id = ? AND account_user_id = ?", (session_id, account_user_id))
    session_exists = cursor.fetchone()
    if not session_exists:
        conn.close()
        raise ApiError(status_code=404, message="chat session not found")

    cursor.execute("""
        SELECT * FROM chat_messages
        WHERE session_id = ?
        ORDER BY created_at ASC
    """, (session_id,))
    rows = cursor.fetchall()
    conn.close()
    messages = []
    for row in rows:
        msg = dict(row)
        if msg['metadata']:
            msg['metadata'] = json.loads(msg['metadata'])
        messages.append(msg)
    return messages
