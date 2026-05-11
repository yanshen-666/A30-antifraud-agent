# -*- coding: utf-8 -*-
"""测试Kimi vision能力"""
import requests
import base64
from app.config import KIMI_API_KEY, KIMI_BASE_URL

# 测试图片路径
test_image = r"C:\Users\Administrator\Pictures\antifraud-training\01443b8c8f13e1f4315f9ccf25f65879.jpg"

# 读取图片并转base64
with open(test_image, 'rb') as f:
    image_data = base64.b64encode(f.read()).decode('utf-8')

# 测试Kimi vision API
headers = {
    "Authorization": f"Bearer {KIMI_API_KEY}",
    "Content-Type": "application/json"
}

# 尝试发送图片
payload = {
    "model": "moonshot-v1-8k",
    "messages": [
        {
            "role": "user",
            "content": [
                {"type": "text", "text": "这张图片是什么内容？"},
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_data}"}}
            ]
        }
    ]
}

print("测试Kimi vision能力...")
response = requests.post(
    f"{KIMI_BASE_URL}/chat/completions",
    json=payload,
    headers=headers
)

print(f"状态码: {response.status_code}")
print(f"响应: {response.text[:500]}")
