# -*- coding: utf-8 -*-
"""删除小红书低质量标题"""
import json

with open('data/sogou_cases.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

filtered = [c for c in data if c.get('source') != '小红书反诈']

print(f'删除前: {len(data)}条')
print(f'删除后: {len(filtered)}条')

with open('data/sogou_cases.json', 'w', encoding='utf-8') as f:
    json.dump(filtered, f, ensure_ascii=False, indent=2)

print('完成！')
