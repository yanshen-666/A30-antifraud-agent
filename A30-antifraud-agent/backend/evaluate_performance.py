# -*- coding: utf-8 -*-
"""性能评估 - 计算F1-score和准确率"""
import json
import time
from app.services.analyzer import analyze_text_risk

# 读取测试集
with open('data/test_dataset.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

test_cases = data['test_cases']
results = []
response_times = []

print("=== 开始性能评估 ===\n")

for case in test_cases:
    start_time = time.time()

    # 分析
    result = analyze_text_risk(case['content'])

    end_time = time.time()
    response_time = end_time - start_time
    response_times.append(response_time)

    # 判断预测结果
    predicted = 'fraud' if result['risk_level'] in ['medium', 'high'] else 'normal'
    actual = case['type']
    correct = (predicted == actual)

    results.append({
        'id': case['id'],
        'actual': actual,
        'predicted': predicted,
        'correct': correct,
        'risk_score': result['risk_score'],
        'response_time': response_time
    })

    print(f"案例{case['id']}: {actual} -> {predicted} {'✓' if correct else '✗'} ({response_time:.2f}s)")

print("\n=== 评估结果 ===\n")

# 计算指标
tp = sum(1 for r in results if r['actual'] == 'fraud' and r['predicted'] == 'fraud')
fp = sum(1 for r in results if r['actual'] == 'normal' and r['predicted'] == 'fraud')
tn = sum(1 for r in results if r['actual'] == 'normal' and r['predicted'] == 'normal')
fn = sum(1 for r in results if r['actual'] == 'fraud' and r['predicted'] == 'normal')

accuracy = (tp + tn) / len(results)
precision = tp / (tp + fp) if (tp + fp) > 0 else 0
recall = tp / (tp + fn) if (tp + fn) > 0 else 0
f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0

avg_response_time = sum(response_times) / len(response_times)

print(f"准确率: {accuracy*100:.2f}%")
print(f"精确率: {precision*100:.2f}%")
print(f"召回率: {recall*100:.2f}%")
print(f"F1-score: {f1_score:.4f}")
print(f"平均响应时间: {avg_response_time:.2f}秒")
print(f"\nTP: {tp}, FP: {fp}, TN: {tn}, FN: {fn}")

# 保存报告
report = {
    'accuracy': accuracy,
    'precision': precision,
    'recall': recall,
    'f1_score': f1_score,
    'avg_response_time': avg_response_time,
    'results': results
}

with open('data/evaluation_report.json', 'w', encoding='utf-8') as f:
    json.dump(report, f, ensure_ascii=False, indent=2)

print("\n报告已保存到 data/evaluation_report.json")
