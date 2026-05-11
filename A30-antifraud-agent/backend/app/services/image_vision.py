# -*- coding: utf-8 -*-
"""图片反诈检测 - 增强版（优化OCR+LLM分析）"""
from PIL import Image
from app.services.kimi_client import kimi_client
from app.services.image_cases import image_case_manager
import json

try:
    import pytesseract
    OCR_AVAILABLE = True
except:
    OCR_AVAILABLE = False

class ImageVisionProcessor:
    def __init__(self):
        # 图片场景分类关键词
        self.scene_keywords = {
            'chat': ['客服', '退款', '订单', 'QQ', '微信', '添加', '联系方式'],
            'payment': ['转账', '支付', '收款', '银行卡', '余额', '金额', '元'],
            'investment': ['收益', '盈利', '投资', '理财', '回报率', '%'],
            'official': ['公安', '检察', '法院', '通缉', '冻结', '案件'],
            'credit': ['征信', '逾期', '信用', '还款', '贷款'],
            'prize': ['中奖', '恭喜', '领取', '奖品', '幸运']
        }

    def analyze_image(self, image_path: str, user_profile: dict = None):
        """分析图片反诈风险"""
        try:
            # 1. OCR提取文字
            if not OCR_AVAILABLE:
                return self._empty_result("OCR功能未安装，请安装Tesseract")

            img = Image.open(image_path)
            try:
                import pytesseract
                text = pytesseract.image_to_string(img, lang='chi_sim+eng').strip()
            except Exception as e:
                return self._empty_result(f"OCR识别失败: {str(e)}")

            if not text or len(text) < 5:
                return self._empty_result("图片无法识别文字或文字过少")

            # 2. 识别图片场景
            scene = self._detect_scene(text)

            # 3. 搜索相关案例
            similar_cases = image_case_manager.search_cases(text)

            # 4. 构建场景化Prompt
            prompt = self._build_scene_prompt(text, scene, similar_cases, user_profile)

            # 5. 调用Kimi分析
            messages = [
                {"role": "system", "content": "你是反诈专家，严格输出JSON格式。"},
                {"role": "user", "content": prompt}
            ]

            response = kimi_client.chat(messages, temperature=0.3)
            result = self._parse_response(response)

            # 6. 添加图片元信息
            result['extracted_text'] = text
            result['scene_type'] = scene
            result['image_analyzed'] = True
            result['similar_cases'] = [{"title": c['title'], "type": c['type']} for c in similar_cases[:3]]

            return result

        except Exception as e:
            return self._empty_result(f"图片分析失败: {str(e)}")

    def _detect_scene(self, text: str):
        """检测图片场景类型"""
        scores = {}
        for scene, keywords in self.scene_keywords.items():
            score = sum(1 for kw in keywords if kw in text)
            if score > 0:
                scores[scene] = score

        if not scores:
            return 'general'

        return max(scores, key=scores.get)

    def _build_scene_prompt(self, text: str, scene: str, similar_cases: list, user_profile: dict = None):
        """构建场景化分析Prompt"""
        scene_prompts = {
            'chat': "这是聊天截图，重点关注：是否冒充客服、是否引导添加私人联系方式、是否要求转账或提供验证码",
            'payment': "这是支付相关截图，重点关注：转账金额是否异常、收款方是否可疑、是否涉及投资理财",
            'investment': "这是投资理财相关截图，重点关注：收益率是否过高、是否承诺保本、是否为虚假平台",
            'official': "这是官方通知类截图，重点关注：是否冒充公检法、是否要求转账到安全账户、是否威胁恐吓",
            'credit': "这是征信相关截图，重点关注：是否声称可消除不良记录、是否收取费用、是否为正规机构",
            'prize': "这是中奖类截图，重点关注：是否要求先付费、是否索要个人信息、是否为钓鱼链接"
        }

        scene_hint = scene_prompts.get(scene, "这是普通图片，全面分析是否存在诈骗风险")
        profile_str = f"用户画像：{user_profile}" if user_profile else "无用户画像"

        # 添加相似案例参考
        cases_ref = ""
        if similar_cases:
            cases_ref = "\n【相似案例参考】\n"
            for case in similar_cases[:2]:
                cases_ref += f"- {case['title']}: {case['description']}\n"

        return f"""你是反诈专家，分析图片OCR提取的文字内容。

【场景类型】{scene}
【分析重点】{scene_hint}
【用户信息】{profile_str}{cases_ref}

【图片文字内容】
{text}

请严格按以下JSON格式输出（不要有其他文字）：
{{
    "risk_level": "low/medium/high",
    "risk_score": 0-100,
    "fraud_types": ["诈骗类型"],
    "evidence": ["证据1", "证据2"],
    "reasoning": "分析推理过程",
    "advice": ["建议1", "建议2"]
}}"""

    def _parse_response(self, response: str):
        """解析Kimi响应"""
        try:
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
        except Exception as e:
            return self._empty_result(f"解析失败: {str(e)}")

    def _empty_result(self, message: str):
        """返回空结果"""
        return {
            "risk_level": "low",
            "risk_score": 0,
            "scam_types": [],
            "evidence": [message],
            "advice": ["请上传清晰的图片"],
            "extracted_text": "",
            "scene_type": "unknown"
        }

image_vision_processor = ImageVisionProcessor()
