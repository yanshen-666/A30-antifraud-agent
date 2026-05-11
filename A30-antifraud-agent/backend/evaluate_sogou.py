# -*- coding: utf-8 -*-
"""
使用搜狗真实数据测试反诈模型
"""
import sys
sys.path.append('D:/projects/A30-antifraud-agent/backend')

import json
import time
from datetime import datetime
from app.services.llm_analyzer import analyze_with_llm

def load_test_dataset():
    """加载测试数据集"""
    with open('D:/projects/A30-antifraud-agent/data/test_dataset_sogou.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    return data['test_cases']

def evaluate_model(test_cases):
    """评估模型性能"""
    results = []
    y_true = []
    y_pred = []
    
    print("=" * 70)
    print("反诈智能助手 - 搜狗真实数据评估报告")
    print("=" * 70)
    print(f"评估时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"数据来源: 搜狗反诈数据")
    print(f"测试样本数: {len(test_cases)}")
    print("=" * 70)
    
    for i, case in enumerate(test_cases, 1):
        print(f"\n[{i}/{len(test_cases)}] 测试案例 #{case['id']}")
        print(f"类型: {case['category']} | 期望: {case['expected_result']}")
        print(f"内容: {case['content'][:80]}...")
        
        # 调用模型
        result = analyze_with_llm(case['content'])
        time.sleep(1.5)  # 避免速率限制
        
        # 判断预测是否正确
        expected = case['expected_result']
        predicted = result['risk_level']
        
        # 二分类：high=诈骗, medium/low=正常
        true_label = 1 if expected == 'high' else 0
        pred_label = 1 if predicted == 'high' else 0
        
        y_true.append(true_label)
        y_pred.append(pred_label)
        
        is_correct = (true_label == pred_label)
        
        results.append({
            'id': case['id'],
            'category': case['category'],
            'expected': expected,
            'predicted': predicted,
            'score': result['risk_score'],
            'scam_types': result.get('scam_types', []),
            'correct': is_correct,
            'content': case['content'][:100]
        })
        
        status = "[OK] 正确" if is_correct else "[ERR] 错误"
        print(f"结果: 预测={predicted}, 分数={result['risk_score']} | {status}")
    
    # 计算指标
    metrics = calculate_metrics(y_true, y_pred)
    
    # 打印报告
    print("\n" + "=" * 70)
    print("评估结果")
    print("=" * 70)
    print(f"准确率 (Accuracy): {metrics['accuracy']:.2%}")
    print(f"精确率 (Precision): {metrics['precision']:.2%}")
    print(f"召回率 (Recall): {metrics['recall']:.2%}")
    print(f"F1-Score: {metrics['f1']:.2%}")
    print("=" * 70)
    
    # 混淆矩阵
    cm = metrics['confusion_matrix']
    print(f"\n混淆矩阵:")
    print(f"  真阳性(TP): {cm['TP']}  假阳性(FP): {cm['FP']}")
    print(f"  真阴性(TN): {cm['TN']}  假阴性(FN): {cm['FN']}")
    
    # 各类别统计
    print("\n各类型识别情况:")
    fraud_types = {}
    for r in results:
        cat = r['category']
        if cat not in fraud_types:
            fraud_types[cat] = {'total': 0, 'correct': 0}
        fraud_types[cat]['total'] += 1
        if r['correct']:
            fraud_types[cat]['correct'] += 1
    
    for cat, stats in sorted(fraud_types.items(), key=lambda x: -x[1]['total']):
        acc = stats['correct'] / stats['total'] if stats['total'] > 0 else 0
        print(f"  {cat}: {stats['correct']}/{stats['total']} ({acc:.0%})")
    
    # 保存报告
    report = {
        'evaluation_time': datetime.now().isoformat(),
        'data_source': '搜狗反诈数据',
        'total_samples': len(test_cases),
        'metrics': metrics,
        'category_stats': fraud_types,
        'detailed_results': results
    }
    
    output_path = 'D:/projects/A30-antifraud-agent/data/evaluation_report_sogou.json'
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    
    print(f"\n详细报告已保存: {output_path}")
    
    return report

def calculate_metrics(y_true, y_pred):
    """计算评估指标"""
    tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
    fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
    tn = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 0)
    fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)
    
    accuracy = (tp + tn) / len(y_true) if len(y_true) > 0 else 0
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1 = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0
    
    return {
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1': f1,
        'confusion_matrix': {
            'TP': tp, 'FP': fp,
            'TN': tn, 'FN': fn
        }
    }

if __name__ == "__main__":
    test_cases = load_test_dataset()
    evaluate_model(test_cases)
