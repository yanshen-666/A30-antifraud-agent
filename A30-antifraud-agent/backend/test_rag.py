# -*- coding: utf-8 -*-
"""测试RAG检索功能"""
from app.services.rag import retriever

# 测试案例
test_queries = [
    "有人让我刷单垫付，说能赚佣金",
    "这个投资项目月收益30%，保本保息",
    "公安局说我涉嫌洗钱，要转账到安全账户"
]

print("=== RAG检索测试 ===\n")
print(f"知识库统计: {retriever.get_statistics()}\n")

for query in test_queries:
    print(f"查询: {query}")
    results = retriever.search(query, top_k=2)
    print(f"检索到 {len(results)} 个相似案例:")
    for i, case in enumerate(results, 1):
        print(f"  {i}. {case.get('title', '未知')} (类型: {case.get('type', '未知')})")
    print()
