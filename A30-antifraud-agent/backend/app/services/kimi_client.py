# -*- coding: utf-8 -*-
"""Kimi API客户端"""
import requests
import time
from app.config import KIMI_API_KEY, KIMI_BASE_URL, KIMI_MODEL

class KimiClient:
    def __init__(self):
        self.api_key = KIMI_API_KEY
        self.base_url = KIMI_BASE_URL
        self.model = KIMI_MODEL
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        self.last_call = 0
    
    def chat(self, messages: list, temperature: float = 0.3, max_retries: int = 3):
        """调用Kimi聊天接口（带重试）"""
        # 速率限制：每次调用间隔至少1秒
        now = time.time()
        if now - self.last_call < 1:
            time.sleep(1 - (now - self.last_call))
        
        url = f"{self.base_url}/chat/completions"
        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature
        }
        
        for attempt in range(max_retries):
            try:
                response = requests.post(url, json=payload, headers=self.headers, timeout=30)
                response.raise_for_status()
                self.last_call = time.time()
                return response.json()["choices"][0]["message"]["content"]
            except requests.exceptions.HTTPError as e:
                if e.response.status_code == 429 and attempt < max_retries - 1:
                    wait_time = 2 ** attempt
                    time.sleep(wait_time)
                    continue
                return f"API调用失败: {str(e)}"
            except Exception as e:
                return f"API调用失败: {str(e)}"

kimi_client = KimiClient()
