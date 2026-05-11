# -*- coding: utf-8 -*-
"""图片案例管理服务"""
import json
from pathlib import Path
from datetime import datetime

class ImageCaseManager:
    def __init__(self):
        self.cases_file = Path("data/image_cases.json")
        self.cases_file.parent.mkdir(parents=True, exist_ok=True)
        self._init_cases()

    def _init_cases(self):
        """初始化案例库"""
        if not self.cases_file.exists():
            default_cases = [
                {
                    "id": 1,
                    "title": "冒充客服退款诈骗",
                    "type": "chat",
                    "description": "诈骗分子冒充电商客服，声称订单异常需要退款，引导添加QQ或微信私聊",
                    "keywords": ["客服", "退款", "订单异常", "添加QQ", "添加微信"],
                    "risk_indicators": ["要求添加私人联系方式", "声称订单问题", "要求提供验证码"],
                    "example_text": "您好，您的订单出现异常，需要办理退款，请添加客服QQ：123456789",
                    "created_at": datetime.now().isoformat()
                },
                {
                    "id": 2,
                    "title": "虚假投资理财诈骗",
                    "type": "investment",
                    "description": "展示虚假高收益截图，诱导投资理财平台",
                    "keywords": ["收益", "盈利", "投资", "理财", "回报率"],
                    "risk_indicators": ["超高收益率", "保本保息承诺", "内部消息"],
                    "example_text": "今日收益+3580元，月收益率35%，稳赚不赔",
                    "created_at": datetime.now().isoformat()
                },
                {
                    "id": 3,
                    "title": "冒充公检法诈骗",
                    "type": "official",
                    "description": "伪造公安、检察院通知，威胁涉嫌犯罪",
                    "keywords": ["公安局", "检察院", "涉嫌", "冻结", "通缉"],
                    "risk_indicators": ["威胁涉嫌犯罪", "要求转账到安全账户", "不得告诉他人"],
                    "example_text": "您涉嫌洗钱案件，请立即将资金转入安全账户配合调查",
                    "created_at": datetime.now().isoformat()
                }
            ]
            self._save_cases(default_cases)

    def _load_cases(self):
        """加载案例"""
        try:
            with open(self.cases_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            return []

    def _save_cases(self, cases):
        """保存案例"""
        with open(self.cases_file, 'w', encoding='utf-8') as f:
            json.dump(cases, f, ensure_ascii=False, indent=2)

    def add_case(self, case_data):
        """添加新案例"""
        cases = self._load_cases()
        new_id = max([c['id'] for c in cases], default=0) + 1
        case_data['id'] = new_id
        case_data['created_at'] = datetime.now().isoformat()
        cases.append(case_data)
        self._save_cases(cases)
        return case_data

    def delete_case(self, case_id: int):
        """删除案例"""
        cases = self._load_cases()
        remaining_cases = [c for c in cases if c.get('id') != case_id]
        deleted = len(remaining_cases) != len(cases)
        self._save_cases(remaining_cases)
        return deleted

    def get_all_cases(self):
        """获取所有案例"""
        return self._load_cases()

    def get_case_by_type(self, case_type):
        """按类型获取案例"""
        cases = self._load_cases()
        return [c for c in cases if c.get('type') == case_type]

    def search_cases(self, text):
        """搜索相关案例"""
        cases = self._load_cases()
        matched = []
        for case in cases:
            keywords = case.get('keywords', [])
            if any(kw in text for kw in keywords):
                matched.append(case)
        return matched

image_case_manager = ImageCaseManager()
