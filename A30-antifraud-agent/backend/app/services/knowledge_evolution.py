# -*- coding: utf-8 -*-
"""自动化进化模块 - 新案例导入"""
import json
from pathlib import Path

class KnowledgeEvolution:
    def __init__(self):
        self.cases_file = Path("data/sogou_cases.json")
        self.cases_file.parent.mkdir(parents=True, exist_ok=True)
        if not self.cases_file.exists():
            self._save_cases([])

    def add_new_case(self, case_data: dict):
        """添加新案例到知识库"""
        cases = self._load_cases()
        cases.append(case_data)
        self._save_cases(cases)
        return {"status": "success", "total": len(cases)}

    def import_from_json(self, json_file: str):
        """从JSON文件批量导入"""
        with open(json_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        source_data = data.get('source_data', [])
        added = 0

        for item in source_data:
            title = item.get('title', '')
            content = item.get('content', '')
            if title and len(content) > 20:
                self.add_new_case({
                    'title': title[:100],
                    'content': content[:500],
                    'type': 'fraud',
                    'source': '新增案例'
                })
                added += 1

        return {"added": added}

    def _load_cases(self):
        with open(self.cases_file, 'r', encoding='utf-8') as f:
            return json.load(f)

    def _save_cases(self, cases):
        with open(self.cases_file, 'w', encoding='utf-8') as f:
            json.dump(cases, f, ensure_ascii=False, indent=2)

knowledge_evolution = KnowledgeEvolution()
