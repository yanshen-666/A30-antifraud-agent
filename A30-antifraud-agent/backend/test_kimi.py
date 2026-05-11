# -*- coding: utf-8 -*-
"""使用Kimi测试完整反诈检测流程"""
from app.services.analyzer import analyze_text_risk

test_cases = [
    "兼职刷单，每单8-15元佣金，先垫付后返款",
    "内部消息，月收益30%，保本保息",
    "明天下午3点开会"
]

print("=== Kimi反诈检测测试 ===\n")

for text in test_cases:
    print(f"输入: {text}")
    result = analyze_text_risk(text)
    print(f"风险等级: {result['risk_level']}")
    print(f"风险分数: {result['risk_score']}")
    print(f"诈骗类型: {result['scam_types']}")
    print(f"相似案例: {[c['title'] for c in result.get('similar_cases', [])]}")
    print()
