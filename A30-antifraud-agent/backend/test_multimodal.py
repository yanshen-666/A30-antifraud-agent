# -*- coding: utf-8 -*-
"""测试Kimi多模态图片识别"""
from app.services.image_multimodal import image_multimodal_processor

test_image = r"C:\Users\Administrator\Pictures\antifraud-training\01443b8c8f13e1f4315f9ccf25f65879.jpg"

print("=== Kimi多模态图片反诈测试 ===\n")
print(f"测试图片: {test_image}\n")

result = image_multimodal_processor.analyze_image(test_image)

print(f"风险等级: {result['risk_level']}")
print(f"风险分数: {result['risk_score']}")
print(f"诈骗类型: {result['scam_types']}")
print(f"\n证据:")
for evidence in result['evidence']:
    print(f"  - {evidence}")
print(f"\n建议:")
for advice in result['advice']:
    print(f"  - {advice}")
print(f"\n多模态: {result.get('multimodal', False)}")
