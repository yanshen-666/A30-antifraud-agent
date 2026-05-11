# -*- coding: utf-8 -*-
"""调试完整流程"""
from app.services.kimi_vision_client import kimi_vision_client

test_image = r"C:\Users\Administrator\Pictures\antifraud-training\01443b8c8f13e1f4315f9ccf25f65879.jpg"

prompt = """你是反诈专家，分析这张图片是否存在诈骗风险。

严格按JSON格式输出：
{
    "risk_level": "low",
    "risk_score": 0,
    "fraud_types": [],
    "evidence": [],
    "reasoning": "",
    "advice": []
}"""

print("调用API...")
response = kimi_vision_client.analyze_image(test_image, prompt)
print(f"\n完整响应:\n{response}\n")
print(f"响应类型: {type(response)}")
print(f"响应长度: {len(response)}")
