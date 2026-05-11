# -*- coding: utf-8 -*-
"""测试增强版图片反诈检测"""
from app.services.image_vision import image_vision_processor

# 测试图片路径（请替换为实际图片）
test_images = [
    r"C:\Users\Administrator\Pictures\antifraud-training\01443b8c8f13e1f4315f9ccf25f65879.jpg"
]

print("=== 图片反诈检测测试 ===\n")

for img_path in test_images:
    try:
        print(f"测试图片: {img_path}")
        result = image_vision_processor.analyze_image(img_path)

        print(f"场景类型: {result.get('scene_type', '未知')}")
        print(f"风险等级: {result['risk_level']}")
        print(f"风险分数: {result['risk_score']}")
        print(f"诈骗类型: {result['scam_types']}")
        print(f"\n提取文字:\n{result.get('extracted_text', '')[:200]}...")
        print(f"\n证据:")
        for evidence in result['evidence']:
            print(f"  - {evidence}")
        print(f"\n建议:")
        for advice in result['advice']:
            print(f"  - {advice}")
        print("\n" + "="*50 + "\n")
    except Exception as e:
        print(f"测试失败: {str(e)}\n")
