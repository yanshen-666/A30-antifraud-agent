# -*- coding: utf-8 -*-
from app.services.llm_analyzer import analyze_with_llm
from app.services.rag import retriever

def analyze_text_risk(text: str, user_profile: dict = None):
    """使用LLM分析文本风险"""
    # LLM分析
    llm_result = analyze_with_llm(text, user_profile)
    
    # RAG检索相似案例
    similar_cases = retriever.search(text, top_k=3)
    llm_result["similar_cases"] = [{"title": c['title'], "type": c['type']} for c in similar_cases]
    
    return llm_result
