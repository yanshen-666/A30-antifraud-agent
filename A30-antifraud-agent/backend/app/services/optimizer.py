# -*- coding: utf-8 -*-
"""
性能优化模块 - 缓存和响应时间优化
"""
from functools import lru_cache
import time

class PerformanceOptimizer:
    def __init__(self):
        self.cache = {}
        self.stats = {"total_requests": 0, "avg_response_time": 0}
    
    @lru_cache(maxsize=100)
    def get_cached_analysis(self, text_hash: str):
        """缓存分析结果"""
        return self.cache.get(text_hash)
    
    def set_cache(self, text_hash: str, result: dict):
        """设置缓存"""
        self.cache[text_hash] = result
    
    def measure_time(self, func):
        """测量执行时间"""
        def wrapper(*args, **kwargs):
            start = time.time()
            result = func(*args, **kwargs)
            elapsed = time.time() - start
            self.stats["total_requests"] += 1
            self.stats["avg_response_time"] = (self.stats["avg_response_time"] * (self.stats["total_requests"] - 1) + elapsed) / self.stats["total_requests"]
            return result, elapsed
        return wrapper

optimizer = PerformanceOptimizer()
