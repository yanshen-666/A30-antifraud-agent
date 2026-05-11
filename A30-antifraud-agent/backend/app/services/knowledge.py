# -*- coding: utf-8 -*-
"""
知识库管理服务
"""
import json
from pathlib import Path

class KnowledgeManager:
    def __init__(self):
        self.cases_file = Path(__file__).parent.parent.parent / "data" / "cases.json"

    def get_all_cases(self):
        """获取所有案例"""
        if self.cases_file.exists():
            with open(self.cases_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        return []

    def add_case(self, case: dict):
        """添加新案例"""
        cases = self.get_all_cases()
        case['id'] = max([c.get('id', 0) for c in cases], default=0) + 1
        cases.append(case)
        self._save_cases(cases)
        return case

    def delete_case(self, case_id: int):
        """删除案例"""
        cases = self.get_all_cases()
        remaining_cases = [c for c in cases if c.get('id') != case_id]
        deleted = len(remaining_cases) != len(cases)
        self._save_cases(remaining_cases)
        return deleted

    def _save_cases(self, cases: list):
        """保存案例"""
        with open(self.cases_file, 'w', encoding='utf-8') as f:
            json.dump(cases, f, ensure_ascii=False, indent=2)

knowledge_manager = KnowledgeManager()
