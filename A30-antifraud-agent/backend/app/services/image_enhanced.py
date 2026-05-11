# -*- coding: utf-8 -*-
"""图片反诈检测 - 增强版（支持聊天截图识别）"""
import pytesseract
from PIL import Image
from app.services.llm_analyzer import analyze_with_llm

class ImageProcessor:
    def __init__(self):
        # 聊天截图关键特征
        self.chat_keywords = [
            '客服', '退款', '订单异常', '添加QQ', '添加微信',
            '验证码', '银行卡', '支付宝', '微信支付', '转账',
            '保证金', '解冻', '激活', '认证', '升级会员'
        ]
        
        # 诈骗平台特征
        self.platform_indicators = [
            'QQ:', 'QQ：', '加QQ', '加我QQ',
            '微信:', '微信：', '加微信', '加我微信',
            '联系方式', '私聊', '私下联系'
        ]
    
    def analyze_image(self, image_path: str, user_profile: dict = None):
        """分析图片内容"""
        try:
            # OCR提取文字
            img = Image.open(image_path)
            text = pytesseract.image_to_string(img, lang='chi_sim+eng')
            
            # 判断是否为聊天截图
            is_chat = self._is_chat_screenshot(text)
            
            if is_chat:
                return self._analyze_chat_screenshot(text, user_profile)
            else:
                return self._analyze_general_image(text, user_profile)
                
        except Exception as e:
            return {
                "risk_level": "low",
                "risk_score": 0,
                "scam_types": [],
                "evidence": [f"图片处理失败: {str(e)}"],
                "advice": ["请重新上传清晰图片"]
            }
    
    def _is_chat_screenshot(self, text: str):
        """判断是否为聊天截图"""
        chat_indicators = [':', '：', '说', '回复', '消息', '聊天']
        return any(indicator in text for indicator in chat_indicators)
    
    def _analyze_chat_screenshot(self, text: str, user_profile: dict = None):
        """分析聊天截图（针对客服诈骗优化）"""
        # 增强提示词
        enhanced_text = f"【聊天截图内容】\n{text}\n\n注意：这是聊天记录截图，请重点关注是否有冒充客服、引导添加联系方式、要求转账等诈骗行为。"
        
        result = analyze_with_llm(enhanced_text, user_profile)
        result['image_type'] = 'chat_screenshot'
        return result
    
    def _analyze_general_image(self, text: str, user_profile: dict = None):
        """分析普通图片"""
        enhanced_text = f"【图片文字内容】\n{text}"
        result = analyze_with_llm(enhanced_text, user_profile)
        result['image_type'] = 'general'
        return result

image_processor_enhanced = ImageProcessor()
