# -*- coding: utf-8 -*-
"""将诈骗数据导入RAG知识库"""
import json
from pathlib import Path

# 读取诈骗数据
data_files = [
    r"C:\Users\Administrator\Desktop\诈骗数据\搜狗反诈.json",
    r"C:\Users\Administrator\Desktop\诈骗数据\搜狗-诈骗套路.json",
    r"C:\Users\Administrator\Desktop\诈骗数据\搜狗诈骗预警.json"
]

all_cases = []
for file_path in data_files:
    with open(file_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
        source_data = data.get('source_data', [])

        for item in source_data:
            all_cases.append({
                'title': item.get('title', '')[:100],
                'content': item.get('content', '')[:500],
                'type': 'fraud',
                'source': '真实案例'
            })

# 保存到项目data目录
output_file = Path("D:/projects/A30-antifraud-agent/backend/data/sogou_cases.json")
with open(output_file, 'w', encoding='utf-8') as f:
    json.dump(all_cases, f, ensure_ascii=False, indent=2)

print(f"导入完成: {len(all_cases)} 条案例")
