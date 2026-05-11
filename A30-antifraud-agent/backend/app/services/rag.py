# -*- coding: utf-8 -*-
"""
RAG 检索增强模块 - 集成搜狗真实数据
"""
import json
from pathlib import Path

class RAGRetriever:
    def __init__(self):
        self.cases = []
        self.sogou_cases = []
        self._load_all_cases()
    
    def _load_all_cases(self):
        """加载所有案例库"""
        # 1. 加载原始案例库
        self._load_original_cases()
        
        # 2. 加载搜狗真实案例
        self._load_sogou_cases()
        
        print(f"[RAG] 知识库加载完成: {len(self.cases)}条原始案例 + {len(self.sogou_cases)}条真实案例")
    
    def _load_original_cases(self):
        """加载原始案例库"""
        cases_file = Path(__file__).parent.parent.parent / "data" / "cases.json"
        if cases_file.exists():
            with open(cases_file, 'r', encoding='utf-8') as f:
                self.cases = json.load(f)
    
    def _load_sogou_cases(self):
        """加载搜狗真实案例"""
        sogou_file = Path(__file__).parent.parent.parent / "data" / "sogou_cases.json"
        if sogou_file.exists():
            with open(sogou_file, 'r', encoding='utf-8') as f:
                cases = json.load(f)
                for case in cases:
                    self.sogou_cases.append({
                        'title': case.get('title', ''),
                        'type': 'fraud',
                        'content': case.get('content', ''),
                        'keywords': self._extract_keywords(case.get('content', '')),
                        'source': case.get('source', '真实案例')
                    })
    
    def _extract_keywords(self, text: str):
        """提取关键词"""
        # 常见诈骗关键词
        keywords = []
        keyword_map = {
            '刷单': ['刷单', '返利', '佣金', '垫付'],
            '贷款': ['贷款', '无抵押', '低息', '保证金'],
            '投资': ['投资', '理财', '高收益', '稳赚'],
            '客服': ['客服', '退款', '赔偿', '订单'],
            '公检法': ['公安', '检察院', '法院', '安全账户'],
            '杀猪盘': ['网恋', '交友', '博彩', '投资'],
            '游戏': ['游戏', '装备', '账号', '充值'],
            '裸聊': ['裸聊', '视频', '敲诈'],
            '中奖': ['中奖', '领奖', '免费'],
            '熟人': ['领导', '熟人', '借钱', '转账']
        }
        
        for category, words in keyword_map.items():
            if any(w in text for w in words):
                keywords.append(category)
        
        return keywords
    
    def search(self, text: str, top_k: int = 3):
        """检索相似案例"""
        all_cases = self.cases + self.sogou_cases
        
        results = []
        for case in all_cases:
            score = self._calculate_similarity(text, case)
            if score > 0:
                results.append({
                    'case': case,
                    'score': score
                })
        
        # 按分数排序
        results.sort(key=lambda x: x['score'], reverse=True)
        
        # 返回top_k
        return [r['case'] for r in results[:top_k]]
    
    def _calculate_similarity(self, text: str, case: dict):
        """计算相似度分数"""
        score = 0
        
        # 1. 关键词匹配
        keywords = case.get('keywords', [])
        for kw in keywords:
            if kw in text:
                score += 2
        
        # 2. 内容包含
        case_content = case.get('content', '')
        case_title = case.get('title', '')
        
        # 简单词重叠
        text_words = set(text.lower().split())
        content_words = set(case_content.lower().split())
        title_words = set(case_title.lower().split())
        
        content_overlap = len(text_words & content_words)
        title_overlap = len(text_words & title_words)
        
        score += content_overlap * 0.5
        score += title_overlap * 1.0
        
        return score
    
    def get_case_by_type(self, fraud_type: str, limit: int = 3):
        """按类型获取案例"""
        all_cases = self.cases + self.sogou_cases
        matched = [c for c in all_cases if fraud_type in c.get('type', '')]
        return matched[:limit]
    
    def get_statistics(self):
        """获取知识库统计"""
        total = len(self.cases) + len(self.sogou_cases)
        return {
            'original_cases': len(self.cases),
            'sogou_cases': len(self.sogou_cases),
            'total_cases': total,
            'total_vectors': total,
            'total': total
        }

retriever = RAGRetriever()
