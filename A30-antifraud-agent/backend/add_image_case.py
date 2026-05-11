# -*- coding: utf-8 -*-
"""图片反诈案例库 - 基于你提供的图片"""
import sys
sys.stdout.reconfigure(encoding='utf-8')

# 这张图片的典型特征
CHAT_SCAM_CASE = {
    "title": "虚假客服退款诈骗",
    "type": "虚假客服诈骗",
    "image_features": [
        "聊天截图格式",
        "自称淘宝/京东客服",
        "声称订单异常需要退款",
        "要求添加QQ/微信私聊",
        "引导进行转账或验证操作"
    ],
    "risk_indicators": [
        "客服主动联系",
        "要求添加私人联系方式",
        "订单异常/质量问题",
        "需要退款/赔偿",
        "要求提供验证码/银行卡"
    ],
    "detection_keywords": [
        "客服", "退款", "订单异常", "添加QQ", "添加微信",
        "质量问题", "赔偿", "验证", "操作"
    ],
    "advice": [
        "官方客服不会主动要求添加私人联系方式",
        "退款操作应在官方平台进行",
        "不要点击陌生链接",
        "不要提供验证码和银行卡信息",
        "遇到可疑情况拨打官方客服电话核实"
    ]
}

# 将此案例添加到知识库
def add_to_knowledge_base():
    """将图片案例添加到知识库"""
    import json
    from pathlib import Path
    
    cases_file = Path(__file__).parent / "data" / "cases.json"
    
    with open(cases_file, 'r', encoding='utf-8') as f:
        cases = json.load(f)
    
    # 检查是否已存在
    if not any(c.get('title') == CHAT_SCAM_CASE['title'] for c in cases):
        cases.append({
            "title": CHAT_SCAM_CASE['title'],
            "type": CHAT_SCAM_CASE['type'],
            "keywords": CHAT_SCAM_CASE['detection_keywords'],
            "features": "、".join(CHAT_SCAM_CASE['image_features']),
            "description": "冒充电商平台客服，以订单异常为由要求添加私人联系方式进行退款操作的诈骗"
        })
        
        with open(cases_file, 'w', encoding='utf-8') as f:
            json.dump(cases, f, ensure_ascii=False, indent=2)
        
        print(f"✅ 已添加案例: {CHAT_SCAM_CASE['title']}")
    else:
        print(f"ℹ️ 案例已存在: {CHAT_SCAM_CASE['title']}")

if __name__ == "__main__":
    add_to_knowledge_base()
