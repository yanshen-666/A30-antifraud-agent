# -*- coding: utf-8 -*-
"""调试Kimi vision响应"""
from app.services.kimi_vision_client import kimi_vision_client

test_image = r"C:\Users\Administrator\Pictures\antifraud-training\01443b8c8f13e1f4315f9ccf25f65879.jpg"

prompt = "请描述这张图片的内容"

print("调用Kimi vision API...")
response = kimi_vision_client.analyze_image(test_image, prompt)
print(f"\n原始响应:\n{response}")
