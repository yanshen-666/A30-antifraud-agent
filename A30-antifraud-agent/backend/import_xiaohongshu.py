# -*- coding: utf-8 -*-
"""导入小红书反诈案例"""
import json
from pathlib import Path

# 读取小红书数据
with open(r"C:\Users\Administrator\Desktop\诈骗数据\反诈 - 小红书.json", 'r', encoding='utf-8') as f:
    data = json.load(f)

cases = []
for item in data:
    title = item.get('字段3', '').strip()
    tag = item.get('字段2', '').strip()

    if title and len(title) > 5:
        cases.append({
            'title': title[:100],
            'content': f"{tag} {title}",
            'type': 'fraud',
            'source': '小红书反诈'
        })

# 追加到现有案例
existing_file = Path("D:/projects/A30-antifraud-agent/backend/data/sogou_cases.json")
with open(existing_file, 'r', encoding='utf-8') as f:
    existing = json.load(f)

existing.extend(cases)

with open(existing_file, 'w', encoding='utf-8') as f:
    json.dump(existing, f, ensure_ascii=False, indent=2)

print(f"小红书案例: {len(cases)}条")
print(f"总案例: {len(existing)}条")
