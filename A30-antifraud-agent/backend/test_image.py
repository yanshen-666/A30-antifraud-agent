# -*- coding: utf-8 -*-
"""测试图片反诈检测"""
from app.services.image_enhanced import image_processor_enhanced

image_path = r"C:\Users\Administrator\Pictures\antifraud-training\01443b8c8f13e1f4315f9ccf25f65879.jpg"

print("=== 图片反诈检测测试 ===\n")
print(f"图片路径: {image_path}\n")

result = image_processor_enhanced.analyze_image(image_path)

print(f"图片类型: {result.get('image_type', '未知')}")
print(f"风险等级: {result['risk_level']}")
print(f"风险分数: {result['risk_score']}")
print(f"诈骗类型: {result['scam_types']}")
print(f"\n证据:")
for evidence in result['evidence']:
    print(f"  - {evidence}")
print(f"\n建议:")
for advice in result['advice']:
    print(f"  - {advice}")
