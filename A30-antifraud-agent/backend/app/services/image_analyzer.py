# -*- coding: utf-8 -*-
"""优化版图片分析 - 直接使用RAG知识库"""
from app.services.kimi_vision_client import kimi_vision_client
from app.services.rag import retriever
import json

class ImageAnalyzer:
    def analyze_image(self, image_path: str, user_profile: dict = None):
        """分析图片"""
        try:
            prompt = self._build_prompt(user_profile)
            response = kimi_vision_client.analyze_image(image_path, prompt)
            result = self._parse_response(response)

            # 使用RAG检索相似案例
            if result.get('scam_types'):
                similar = retriever.search(' '.join(result['scam_types']), top_k=2)
                result['similar_cases'] = [{"title": c.get('title', ''), "source": c.get('source', '')} for c in similar]

            return result
        except Exception as e:
            return {"risk_level": "low", "risk_score": 0, "scam_types": [],
                    "evidence": [f"分析失败: {str(e)}"], "advice": ["请重新上传"]}
