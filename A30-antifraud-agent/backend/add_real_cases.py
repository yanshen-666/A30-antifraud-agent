# -*- coding: utf-8 -*-
"""从JSON数据中提取诈骗案例文本，添加到案例库"""
import json
from app.services.image_cases import image_case_manager

# 读取搜狗诈骗数据
json_files = [
    r"C:\Users\Administrator\Desktop\诈骗数据\搜狗反诈.json",
    r"C:\Users\Administrator\Desktop\诈骗数据\搜狗-诈骗套路.json"
]

print("=== 添加真实诈骗案例到知识库 ===\n")

added_count = 0
for json_file in json_files:
    try:
        with open(json_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        # 获取source_data
        source_data = data.get('source_data', [])

        # 提取前5个案例
        for item in source_data[:5]:
            title = item.get('title', '')
            content = item.get('content', '')

            if not title or not content or len(content) < 20:
                continue

            # 简单分类
            case_type = 'general'
            if any(kw in title + content for kw in ['客服', '退款', '订单']):
                case_type = 'chat'
            elif any(kw in title + content for kw in ['投资', '理财', '收益']):
                case_type = 'investment'
            elif any(kw in title + content for kw in ['公安', '法院', '检察']):
                case_type = 'official'

            # 提取关键词
            keywords = []
            for kw in ['客服', '退款', '投资', '理财', '公安', '转账', '验证码', 'QQ', '微信']:
                if kw in content:
                    keywords.append(kw)

            case_data = {
                "title": title[:50],
                "type": case_type,
                "description": content[:200],
                "keywords": keywords[:5],
                "risk_indicators": ["真实案例"],
                "example_text": content[:100]
            }

            image_case_manager.add_case(case_data)
            added_count += 1
            print(f"添加案例: {title[:30]}")

    except Exception as e:
        print(f"处理文件失败: {str(e)}")

print(f"\n总共添加 {added_count} 个真实案例")
print(f"案例库总数: {len(image_case_manager.get_all_cases())}")
