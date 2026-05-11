# -*- coding: utf-8 -*-
"""图片分析服务"""
from PIL import Image
import pytesseract
from app.services.llm_analyzer import analyze_with_llm

class ImageProcessor:
    def extract_text(self, image_path: str):
        """OCR提取图片文字"""
        try:
            img = Image.open(image_path)
            text = pytesseract.image_to_string(img, lang='chi_sim+eng')
            return {"text": text.strip(), "success": True}
        except Exception as e:
            return {"text": "", "success": False, "error": str(e)}
    
    def analyze_image(self, image_path: str, user_profile: dict = None):
        """分析图片中的诈骗风险"""
        ocr_result = self.extract_text(image_path)
        
        if not ocr_result["success"] or not ocr_result["text"]:
            return {
                "risk_level": "low",
                "risk_score": 0,
                "scam_types": [],
                "evidence": ["图片无法识别文字"],
                "advice": ["请上传清晰图片"],
                "extracted_text": ""
            }
        
        text = ocr_result["text"]
        result = analyze_with_llm(f"[图片内容] {text}", user_profile)
        result["extracted_text"] = text
        return result

image_processor = ImageProcessor()
