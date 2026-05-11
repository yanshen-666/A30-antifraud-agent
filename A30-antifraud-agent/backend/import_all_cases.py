# -*- coding: utf-8 -*-
"""批量导入所有诈骗案例"""
import json
from app.services.image_cases import image_case_manager

json_files = [
    (r"C:\Users\Administrator\Desktop\诈骗数据\搜狗反诈.json", "搜狗反诈"),
    (r"C:\Users\Administrator\Desktop\诈骗数据\搜狗-诈骗套路.json", "诈骗套路"),
    (r"C:\Users\Administrator\Desktop\诈骗数据\搜狗诈骗预警.json", "诈骗预警")
]

print("=== 批量导入所有诈骗案例 ===\n")

total_added = 0
for json_file, source_name in json_files:
    try:
        with open(json_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        source_data = data.get('source_data', [])
        print(f"{source_name}: 共 {len(source_data)} 条数据")

        for item in source_data:
            title = item.get('title', '')
            content = item.get('content', '')

            if not title or len(content) < 20:
                continue

            # 智能分类
            case_type = 'general'
            if any(kw in title + content for kw in ['客服', '退款', '订单', 'QQ', '微信']):
                case_type = 'chat'
            elif any(kw in title + content for kw in ['投资', '理财', '收益', '盈利']):
                case_type = 'investment'
            elif any(kw in title + content for kw in ['公安', '法院', '检察', '警察']):
                case_type = 'official'
            elif any(kw in title + content for kw in ['征信', '信用', '贷款']):
                case_type = 'credit'
            elif any(kw in title + content for kw in ['中奖', '奖品']):
                case_type = 'prize'
            elif any(kw in title + content for kw in ['转账', '支付', '银行卡']):
                case_type = 'payment'

            # 提取关键词
            keywords = []
            for kw in ['客服', '退款', '投资', '理财', '公安', '转账', '验证码', 'QQ', '微信', '银行卡', '中奖', '征信']:
                if kw in content:
                    keywords.append(kw)

            case_data = {
                "title": title[:80],
                "type": case_type,
                "description": content[:300],
                "keywords": keywords[:8],
                "risk_indicators": [source_name],
                "example_text": content[:150]
            }

            image_case_manager.add_case(case_data)
            total_added += 1

        print(f"  已添加: {total_added} 条\n")

    except Exception as e:
        print(f"处理失败: {str(e)}\n")

print(f"总共添加: {total_added} 条案例")
print(f"案例库总数: {len(image_case_manager.get_all_cases())}")
