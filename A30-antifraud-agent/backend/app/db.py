# -*- coding: utf-8 -*-
import sqlite3
import json
from datetime import datetime
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "data" / "antifraud.db"
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

def ensure_column(cursor, table: str, column: str, definition: str):
    existing_columns = {row[1] for row in cursor.execute(f"PRAGMA table_info({table})").fetchall()}
    if column not in existing_columns:
        cursor.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")


def get_db():
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    cursor = conn.cursor()

    # 账号用户表
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS account_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        display_name TEXT NOT NULL,
        avatar_url TEXT,
        phone TEXT,
        auth_provider TEXT NOT NULL DEFAULT 'guest',
        guest_id TEXT,
        wechat_openid TEXT,
        wechat_unionid TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # 登录会话表
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS auth_sessions (
        token TEXT PRIMARY KEY,
        account_user_id INTEGER NOT NULL,
        auth_provider TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP,
        FOREIGN KEY (account_user_id) REFERENCES account_users(id)
    )
    """)

    # 检测记录表
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS detection_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT,
        risk_level TEXT,
        risk_score REAL,
        scam_types TEXT,
        evidence TEXT,
        advice TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # 用户画像表
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS user_profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_user_id INTEGER,
        name TEXT,
        age_group TEXT,
        occupation TEXT,
        risk_preference TEXT,
        is_current INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (account_user_id) REFERENCES account_users(id)
    )
    """)
    ensure_column(cursor, 'user_profiles', 'account_user_id', 'INTEGER')

    # 监护人表
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS guardians (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_user_id INTEGER,
        name TEXT,
        phone TEXT,
        notify_level TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (account_user_id) REFERENCES account_users(id)
    )
    """)
    ensure_column(cursor, 'guardians', 'account_user_id', 'INTEGER')

    # 风险事件表
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS risk_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_user_id INTEGER,
        source TEXT,
        source_filename TEXT,
        risk_level TEXT,
        risk_score REAL,
        scam_types TEXT,
        evidence TEXT,
        advice TEXT,
        guardian_notification TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (account_user_id) REFERENCES account_users(id)
    )
    """)

    # 聊天会话表
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS chat_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_user_id INTEGER,
        user_id TEXT,
        title TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (account_user_id) REFERENCES account_users(id)
    )
    """)
    ensure_column(cursor, 'chat_sessions', 'account_user_id', 'INTEGER')

    # 聊天消息表
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS chat_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER,
        role TEXT,
        content TEXT,
        message_type TEXT,
        file_name TEXT,
        file_url TEXT,
        metadata TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (session_id) REFERENCES chat_sessions(id)
    )
    """)

    conn.commit()
    conn.close()

init_db()
