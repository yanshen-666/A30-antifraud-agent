# -*- coding: utf-8 -*-
from app.exceptions import ApiError
from app.models.database import DetectionRecord, Guardian, UserProfile
from app.db import get_db
import json


def save_detection(record: DetectionRecord):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO detection_records (text, risk_level, risk_score, scam_types, evidence, advice)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (record.text, record.risk_level, record.risk_score,
          json.dumps(record.scam_types), json.dumps(record.evidence), json.dumps(record.advice)))
    record.id = cursor.lastrowid
    conn.commit()
    conn.close()
    return record


def get_recent_detections(limit: int = 10):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM detection_records ORDER BY created_at DESC LIMIT ?", (limit,))
    rows = cursor.fetchall()
    conn.close()

    records = []
    for row in rows:
        r = DetectionRecord(row['text'], row['risk_level'], row['risk_score'],
                           json.loads(row['scam_types']), json.loads(row['evidence']), json.loads(row['advice']))
        r.id = row['id']
        r.created_at = row['created_at']
        records.append(r)
    return records


def save_risk_event(result: dict, source: str, source_filename: str | None = None, account_user_id: int | None = None, guardian_notification: dict | None = None):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO risk_events (account_user_id, source, source_filename, risk_level, risk_score, scam_types, evidence, advice, guardian_notification)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        account_user_id,
        source,
        source_filename,
        result.get('risk_level', 'low'),
        result.get('risk_score', 0),
        json.dumps(result.get('scam_types', []), ensure_ascii=False),
        json.dumps(result.get('evidence', []), ensure_ascii=False),
        json.dumps(result.get('advice', []), ensure_ascii=False),
        json.dumps(guardian_notification, ensure_ascii=False) if guardian_notification else None,
    ))
    event_id = cursor.lastrowid
    conn.commit()
    cursor.execute("SELECT * FROM risk_events WHERE id = ?", (event_id,))
    row = cursor.fetchone()
    conn.close()
    return _serialize_risk_event(row)


def get_risk_events(account_user_id: int | None = None, limit: int = 50):
    conn = get_db()
    cursor = conn.cursor()
    if account_user_id is None:
        cursor.execute("SELECT * FROM risk_events WHERE account_user_id IS NULL ORDER BY created_at DESC LIMIT ?", (limit,))
    else:
        cursor.execute("SELECT * FROM risk_events WHERE account_user_id = ? ORDER BY created_at DESC LIMIT ?", (account_user_id, limit))
    rows = cursor.fetchall()
    conn.close()
    return [_serialize_risk_event(row) for row in rows]


def _serialize_risk_event(row):
    if row is None:
        return None
    return {
        'id': row['id'],
        'source': row['source'],
        'source_filename': row['source_filename'],
        'risk_level': row['risk_level'],
        'risk_score': row['risk_score'],
        'scam_types': json.loads(row['scam_types']) if row['scam_types'] else [],
        'evidence': json.loads(row['evidence']) if row['evidence'] else [],
        'advice': json.loads(row['advice']) if row['advice'] else [],
        'guardian_notification': json.loads(row['guardian_notification']) if row['guardian_notification'] else None,
        'created_at': row['created_at'],
    }


def save_profile(profile: UserProfile, account_user_id: int | None = None):
    owner_id = account_user_id if account_user_id is not None else getattr(profile, 'account_user_id', None)
    conn = get_db()
    cursor = conn.cursor()
    if owner_id is None:
        cursor.execute("UPDATE user_profiles SET is_current = 0 WHERE account_user_id IS NULL")
    else:
        cursor.execute("UPDATE user_profiles SET is_current = 0 WHERE account_user_id = ?", (owner_id,))
    cursor.execute("""
        INSERT INTO user_profiles (account_user_id, name, age_group, occupation, risk_preference, is_current)
        VALUES (?, ?, ?, ?, ?, 1)
    """, (owner_id, getattr(profile, 'name', '默认配置'), profile.age_group, profile.occupation, profile.risk_preference))
    profile.id = cursor.lastrowid
    profile.account_user_id = owner_id
    conn.commit()
    conn.close()
    return profile


def get_profile(account_user_id: int | None = None):
    conn = get_db()
    cursor = conn.cursor()
    if account_user_id is None:
        cursor.execute("SELECT * FROM user_profiles WHERE account_user_id IS NULL AND is_current = 1 ORDER BY id DESC LIMIT 1")
    else:
        cursor.execute("SELECT * FROM user_profiles WHERE account_user_id = ? AND is_current = 1 ORDER BY id DESC LIMIT 1", (account_user_id,))
    row = cursor.fetchone()
    conn.close()
    if row:
        p = UserProfile(row['age_group'], row['occupation'], row['risk_preference'], row['account_user_id'])
        p.id = row['id']
        p.name = row['name']
        return p
    return None


def get_all_profiles(account_user_id: int | None = None):
    conn = get_db()
    cursor = conn.cursor()
    if account_user_id is None:
        cursor.execute("SELECT * FROM user_profiles WHERE account_user_id IS NULL ORDER BY created_at DESC")
    else:
        cursor.execute("SELECT * FROM user_profiles WHERE account_user_id = ? ORDER BY created_at DESC", (account_user_id,))
    rows = cursor.fetchall()
    conn.close()
    profiles = []
    for row in rows:
        p = UserProfile(row['age_group'], row['occupation'], row['risk_preference'], row['account_user_id'])
        p.id = row['id']
        p.name = row['name']
        profiles.append(p)
    return profiles


def set_current_profile(profile_id: int, account_user_id: int | None = None):
    conn = get_db()
    cursor = conn.cursor()
    if account_user_id is None:
        cursor.execute("SELECT id FROM user_profiles WHERE id = ? AND account_user_id IS NULL", (profile_id,))
    else:
        cursor.execute("SELECT id FROM user_profiles WHERE id = ? AND account_user_id = ?", (profile_id, account_user_id))
    exists = cursor.fetchone()
    if not exists:
        conn.close()
        raise ApiError(status_code=404, message="profile not found")
    if account_user_id is None:
        cursor.execute("UPDATE user_profiles SET is_current = 0 WHERE account_user_id IS NULL")
        cursor.execute("UPDATE user_profiles SET is_current = 1 WHERE id = ? AND account_user_id IS NULL", (profile_id,))
    else:
        cursor.execute("UPDATE user_profiles SET is_current = 0 WHERE account_user_id = ?", (account_user_id,))
        cursor.execute("UPDATE user_profiles SET is_current = 1 WHERE id = ? AND account_user_id = ?", (profile_id, account_user_id))
    conn.commit()
    conn.close()


def delete_profile(profile_id: int, account_user_id: int | None = None):
    conn = get_db()
    cursor = conn.cursor()
    if account_user_id is None:
        cursor.execute("DELETE FROM user_profiles WHERE id = ? AND account_user_id IS NULL", (profile_id,))
    else:
        cursor.execute("DELETE FROM user_profiles WHERE id = ? AND account_user_id = ?", (profile_id, account_user_id))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


def add_guardian(guardian: Guardian, account_user_id: int | None = None):
    owner_id = account_user_id if account_user_id is not None else getattr(guardian, 'account_user_id', None)
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO guardians (account_user_id, name, phone, notify_level)
        VALUES (?, ?, ?, ?)
    """, (owner_id, guardian.name, guardian.phone, guardian.notify_level))
    guardian.id = cursor.lastrowid
    guardian.account_user_id = owner_id
    conn.commit()
    conn.close()
    return guardian


def update_guardian(guardian_id: int, name: str, phone: str, notify_level: str, account_user_id: int | None = None):
    conn = get_db()
    cursor = conn.cursor()
    if account_user_id is None:
        cursor.execute(
            "UPDATE guardians SET name = ?, phone = ?, notify_level = ? WHERE id = ? AND account_user_id IS NULL",
            (name, phone, notify_level, guardian_id),
        )
    else:
        cursor.execute(
            "UPDATE guardians SET name = ?, phone = ?, notify_level = ? WHERE id = ? AND account_user_id = ?",
            (name, phone, notify_level, guardian_id, account_user_id),
        )
    updated = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return updated


def delete_guardian(guardian_id: int, account_user_id: int | None = None):
    conn = get_db()
    cursor = conn.cursor()
    if account_user_id is None:
        cursor.execute("DELETE FROM guardians WHERE id = ? AND account_user_id IS NULL", (guardian_id,))
    else:
        cursor.execute("DELETE FROM guardians WHERE id = ? AND account_user_id = ?", (guardian_id, account_user_id))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


def get_guardians(account_user_id: int | None = None):
    conn = get_db()
    cursor = conn.cursor()
    if account_user_id is None:
        cursor.execute("SELECT * FROM guardians WHERE account_user_id IS NULL ORDER BY created_at DESC")
    else:
        cursor.execute("SELECT * FROM guardians WHERE account_user_id = ? ORDER BY created_at DESC", (account_user_id,))
    rows = cursor.fetchall()
    conn.close()
    guardians = []
    for row in rows:
        g = Guardian(row['name'], row['phone'], row['notify_level'], row['account_user_id'])
        g.id = row['id']
        guardians.append(g)
    return guardians
