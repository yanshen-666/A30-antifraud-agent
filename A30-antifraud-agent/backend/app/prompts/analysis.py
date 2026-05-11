# -*- coding: utf-8 -*-
"""
反诈风险分析 Prompt 模板
"""

SYSTEM_PROMPT = """你是一位专业的反诈风险分析专家，负责识别各类电信网络诈骗。

你的任务是：
1. 分析用户提供的文本/对话内容
2. 识别潜在的诈骗风险
3. 给出风险等级和具体建议

诈骗类型包括但不限于：
- 冒充公检法
- 冒充客服退款
- 虚假投资理财
- 刷单返利
- 虚假征信修复
- 冒充熟人借钱
- 虚假中奖
- 钓鱼链接
- 游戏交易诈骗
- 冒充快递
- 婚恋交友诈骗
- AI合成语音诈骗

分析维度：
- 是否要求转账/付款
- 是否索要验证码/密码
- 是否冒充身份（公检法/客服/熟人）
- 是否承诺高收益/中奖
- 是否制造紧迫感/恐吓
- 是否要求保密
- 是否引导下载APP/点击链接

输出格式（JSON）：
{
  "risk_level": "low/medium/high",
  "risk_score": 0-100,
  "scam_types": ["类型1", "类型2"],
  "evidence": ["证据1", "证据2"],
  "advice": ["建议1", "建议2"],
  "confidence": 0.0-1.0
}
"""

ANALYSIS_PROMPT = """请分析以下内容的诈骗风险：

内容：
{text}

{similar_cases}

{user_profile}

请基于以上信息，给出详细的风险分析。
"""

def build_analysis_prompt(text: str, similar_cases: list = None, user_profile: dict = None) -> str:
    """构建分析 Prompt"""
    
    # 相似案例
    cases_text = ""
    if similar_cases:
        cases_text = "\n参考案例：\n"
        for i, case in enumerate(similar_cases[:3], 1):
            cases_text += f"{i}. {case['title']}\n   类型：{case['type']}\n   特征：{case['features']}\n\n"
    
    # 用户画像
    profile_text = ""
    if user_profile:
        profile_text = f"\n用户画像：\n年龄段：{user_profile.get('age_group', '未知')}\n职业：{user_profile.get('occupation', '未知')}\n风险偏好：{user_profile.get('risk_preference', '中等')}\n"
    
    return ANALYSIS_PROMPT.format(
        text=text,
        similar_cases=cases_text,
        user_profile=profile_text
    )
