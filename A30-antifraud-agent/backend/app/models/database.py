# -*- coding: utf-8 -*-
from datetime import datetime
from typing import Optional

class DetectionRecord:
    def __init__(self, text: str, risk_level: str, risk_score: int, scam_types: list, evidence: list, advice: list):
        self.id = None
        self.text = text
        self.risk_level = risk_level
        self.risk_score = risk_score
        self.scam_types = scam_types
        self.evidence = evidence
        self.advice = advice
        self.created_at = datetime.now()

class UserProfile:
    def __init__(self, age_group: str, occupation: str, risk_preference: str, account_user_id: int | None = None):
        self.id = None
        self.account_user_id = account_user_id
        self.age_group = age_group
        self.occupation = occupation
        self.risk_preference = risk_preference


class AccountUser:
    def __init__(self, display_name: str, auth_provider: str = "guest"):
        self.id = None
        self.display_name = display_name
        self.avatar_url = None
        self.phone = None
        self.auth_provider = auth_provider
        self.guest_id = None
        self.wechat_openid = None
        self.wechat_unionid = None

class Guardian:
    def __init__(self, name: str, phone: str, notify_level: str, account_user_id: int | None = None):
        self.id = None
        self.account_user_id = account_user_id
        self.name = name
        self.phone = phone
        self.notify_level = notify_level
