# -*- coding: utf-8 -*-
"""模拟图片反诈测试（不依赖OCR）"""
from app.services.image_cases import image_case_manager
from app.services.kimi_client import kimi_client
import json

# 模拟不同场景的图片文字内容
test_cases = [
    {
        "name": "客服诈骗聊天截图",
        "text": """
客服小王：您好，您的订单出现异常，需要办理退款
客服小王：请添加我的QQ：987654321，我帮您处理
用户：好的
客服小王：请提供您的银行卡号和验证码
        """,
        "expected_risk": "high"
    },
    {
        "name": "投资理财截图",
        "text": """
今日收益：+5680元
累计收益：+38,900元
月收益率：42%
稳赚不赔，保本保息
立即投资，抓住机会
        """,
        "expected_risk": "high"
    },
    {
        "name": "正常聊天",
        "text": """
小明：明天下午开会
小红：好的，几点？
小明：3点，会议室A
        """,
        "expected_risk": "low"
    }
]

print("=== 图片反诈功能测试 ===\n")

# 测试案例库
print("1. 测试案例库功能")
cases = image_case_manager.get_all_cases()
print(f"   案例总数: {len(cases)}")
for case in cases:
    print(f"   - {case['title']} ({case['type']})")
print()

# 测试文本分析
print("2. 测试反诈分析功能\n")
for idx, test in enumerate(test_cases, 1):
    print(f"测试 {idx}: {test['name']}")
    print(f"预期风险: {test['expected_risk']}")

    # 搜索相似案例
    similar = image_case_manager.search_cases(test['text'])
    print(f"匹配案例: {len(similar)}个")

    # 构建分析Prompt
    prompt = f"""分析以下图片文字内容的诈骗风险：

{test['text']}

严格按JSON格式输出：
{{
    "risk_level": "low/medium/high",
    "risk_score": 0-100,
    "fraud_types": ["类型"],
    "evidence": ["证据"],
    "advice": ["建议"]
}}"""

    try:
        messages = [
            {"role": "system", "content": "你是反诈专家，严格输出JSON。"},
            {"role": "user", "content": prompt}
        ]
        response = kimi_client.chat(messages, temperature=0.3)

        # 解析结果
        response_clean = response.strip()
        if "```json" in response_clean:
            response_clean = response_clean.split("```json")[1].split("```")[0].strip()

        start = response_clean.find('{')
        end = response_clean.rfind('}') + 1
        if start >= 0 and end > start:
            result = json.loads(response_clean[start:end])
            print(f"分析结果: {result['risk_level']} (分数: {result['risk_score']})")
            print(f"诈骗类型: {result.get('fraud_types', [])}")
            print(f"证据: {result.get('evidence', [])[:2]}")
        else:
            print("解析失败")
    except Exception as e:
        print(f"测试失败: {str(e)}")

    print("-" * 50 + "\n")

print("测试完成！")
