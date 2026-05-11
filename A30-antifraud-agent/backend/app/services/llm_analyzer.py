# -*- coding: utf-8 -*-
"""基于LLM的反诈分析 - 集成RAG知识库"""
import json
from app.services.kimi_client import kimi_client
from app.services.rag import retriever
from app.prompts.fraud_detection import FRAUD_DETECTION_PROMPT

def analyze_with_llm(text: str, user_profile: dict = None):
    """使用Kimi分析文本风险（集成RAG）"""
    # 1. RAG检索相似案例
    similar_cases = retriever.search(text, top_k=3)
    
    # 2. 构建案例参考文本
    cases_reference = ""
    if similar_cases:
        cases_reference = "\n\n【参考案例】\n"
        for i, case in enumerate(similar_cases, 1):
            cases_reference += f"案例{i}: {case.get('title', '未知类型')}\n"
            cases_reference += f"描述: {case.get('content', '')[:150]}...\n"
            if case.get('source') == '搜狗真实案例':
                cases_reference += "[来源: 真实案例库]\n"
    
    # 3. 构建Prompt
    profile_str = f"年龄段: {user_profile.get('age_group', '未知')}, 职业: {user_profile.get('occupation', '未知')}" if user_profile else "无"
    
    prompt = FRAUD_DETECTION_PROMPT.format(content=text + cases_reference, profile=profile_str)
    
    messages = [
        {"role": "system", "content": "你是反诈专家，输出严格JSON格式。参考相似案例进行分析。"},
        {"role": "user", "content": prompt}
    ]
    
    response = kimi_client.chat(messages, temperature=0.3)
    
    try:
        # 提取JSON
        response_clean = response.strip()
        if "```json" in response_clean:
            response_clean = response_clean.split("```json")[1].split("```")[0].strip()
        elif "```" in response_clean:
            response_clean = response_clean.split("```")[1].split("```")[0].strip()
        
        # 查找JSON对象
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
            "reasoning": result.get("reasoning", ""),
            "confidence": min(result.get("risk_score", 0) / 100, 0.95),
            "similar_cases": [{"title": c.get('title', ''), "type": c.get('type', '')} for c in similar_cases]
        }
    except Exception as e:
        print(f"解析失败: {e}, 原始响应: {response[:200]}")
        return {
            "risk_level": "low", 
            "risk_score": 0, 
            "scam_types": [], 
            "evidence": [], 
            "advice": ["分析失败"], 
            "confidence": 0,
            "similar_cases": []
        }
