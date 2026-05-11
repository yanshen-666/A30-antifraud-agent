# -*- coding: utf-8 -*-
"""图片反诈检测 - 多模态版本（使用RAG知识库）"""
from app.services.kimi_vision_client import kimi_vision_client
from app.services.rag import retriever
import json


class ImageMultimodalProcessor:
    def __init__(self):
        self.scene_keywords = {
            'chat': ['聊天', '对话', '消息'],
            'payment': ['转账', '支付', '收款'],
            'investment': ['收益', '投资', '理财'],
            'official': ['公安', '法院', '通知'],
            'credit': ['征信', '信用', '贷款'],
            'prize': ['中奖', '奖品', '领取']
        }

    def analyze_image(self, image_path: str, user_profile: dict = None):
        """多模态分析图片"""
        prompt = self._build_vision_prompt(user_profile)

        # 调用Kimi vision分析
        response = kimi_vision_client.analyze_image(image_path, prompt)
        result = self._parse_response(response)

        # 使用RAG检索相似案例
        if result.get('scam_types'):
            search_text = ' '.join(result['scam_types'])
            similar = retriever.search(search_text, top_k=3)
            result['similar_cases'] = [{"title": c.get('title', ''), "source": c.get('source', '')} for c in similar]

        result['image_analyzed'] = True
        result['multimodal'] = True
        return result

    def _build_vision_prompt(self, user_profile: dict = None):
        """构建vision分析Prompt"""
        profile_str = f"用户画像：{user_profile}" if user_profile else ""

        return f"""你是反诈专家，分析这张图片是否存在诈骗风险。

请识别图片内容，重点关注：
1. 聊天截图 - 是否冒充客服、引导添加私人联系方式、索要验证码
2. 支付界面 - 转账金额是否异常、收款方是否可疑
3. 投资理财 - 收益率是否过高、是否承诺保本
4. 官方通知 - 是否冒充公检法、是否威胁恐吓
5. 征信相关 - 是否声称可消除记录、是否收费
6. 中奖信息 - 是否要求先付费、是否钓鱼链接

{profile_str}

严格按JSON格式输出：
{{
    "risk_level": "low/medium/high",
    "risk_score": 0-100,
    "fraud_types": ["诈骗类型"],
    "evidence": ["证据1", "证据2"],
    "reasoning": "分析过程",
    "advice": ["建议1", "建议2"]
}}"""

    def _parse_response(self, response: str):
        """解析响应"""
        response_clean = response.strip()
        if "```json" in response_clean:
            response_clean = response_clean.split("```json")[1].split("```")[0].strip()
        elif "```" in response_clean:
            response_clean = response_clean.split("```")[1].split("```")[0].strip()

        start = response_clean.find('{')
        end = response_clean.rfind('}') + 1
        if start >= 0 and end > start:
            response_clean = response_clean[start:end]

        result = json.loads(response_clean)
        return {
            "risk_level": result.get("risk_level", "low"),
            "risk_score": result.get("risk_score", 0),
            "scam_types": result.get("fraud_types", []),
            "evidence": result.get("evidence", []),
            "advice": result.get("advice", ["保持警惕"]),
            "reasoning": result.get("reasoning", "")
        }


image_multimodal_processor = ImageMultimodalProcessor()

