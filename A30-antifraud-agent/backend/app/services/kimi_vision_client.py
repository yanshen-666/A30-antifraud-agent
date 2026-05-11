# -*- coding: utf-8 -*-
"""Kimi Vision客户端 - 支持图片识别"""
import requests
import base64
import time
from app.config import KIMI_API_KEY, KIMI_BASE_URL, KIMI_VISION_MODEL

class KimiVisionClient:
    def __init__(self):
        self.api_key = KIMI_API_KEY
        self.base_url = KIMI_BASE_URL
        self.model = KIMI_VISION_MODEL
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        self.last_call = 0

    def analyze_image(self, image_path: str, prompt: str, temperature: float = 1.0):
        """分析图片内容"""
        # 速率限制
        now = time.time()
        if now - self.last_call < 1:
            time.sleep(1 - (now - self.last_call))

        # 读取图片转base64
        with open(image_path, 'rb') as f:
            image_data = base64.b64encode(f.read()).decode('utf-8')

        url = f"{self.base_url}/chat/completions"
        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_data}"}}
                    ]
                }
            ],
            "temperature": temperature
        }

        try:
            response = requests.post(url, json=payload, headers=self.headers, timeout=30)
            response.raise_for_status()
            self.last_call = time.time()
            return response.json()["choices"][0]["message"]["content"]
        except requests.exceptions.HTTPError as e:
            error_detail = e.response.text if hasattr(e.response, 'text') else str(e)
            return f"API调用失败: {error_detail}"
        except Exception as e:
            return f"API调用失败: {str(e)}"

kimi_vision_client = KimiVisionClient()
