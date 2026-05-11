# -*- coding: utf-8 -*-
"""
评估脚本 - 测试系统准确率和F1-score
"""
import json
import requests
from pathlib import Path
from report_generator import generate_evaluation_report

def load_test_data():
    """加载测试数据"""
    fraud_file = Path(__file__).parent.parent / "data" / "test_dataset_fraud.json"
    safe_file = Path(__file__).parent.parent / "data" / "test_dataset_safe.json"
    
    with open(fraud_file, 'r', encoding='utf-8') as f:
        fraud_data = json.load(f)
    with open(safe_file, 'r', encoding='utf-8') as f:
        safe_data = json.load(f)
    
    return fraud_data + safe_data

def analyze_text(text):
    """调用API分析文本"""
    try:
        response = requests.post(
            'http://localhost:8000/api/analyze/text',
            json={'text': text},
            timeout=10
        )
        return response.json()
    except Exception as e:
        print(f"Error: {e}")
        return None

def evaluate():
    """运行评估"""
    test_data = load_test_data()
    results = []
    
    print(f"开始评估，共 {len(test_data)} 个测试案例...")
    
    for item in test_data:
        result = analyze_text(item['content'])
        if result:
            predicted = 'fraud' if result['risk_level'] in ['high', 'medium'] else 'safe'
            actual = item['label']
            correct = predicted == actual
            
            results.append({
                'id': item['id'],
                'actual': actual,
                'predicted': predicted,
                'correct': correct,
                'risk_score': result['risk_score']
            })
            
            print(f"案例 {item['id']}: {'✓' if correct else '✗'} (实际:{actual}, 预测:{predicted})")
    
    return results

def calculate_metrics(results):
    """计算评估指标"""
    total = len(results)
    correct = sum(1 for r in results if r['correct'])
    
    # 准确率
    accuracy = correct / total if total > 0 else 0
    
    # 混淆矩阵
    tp = sum(1 for r in results if r['actual'] == 'fraud' and r['predicted'] == 'fraud')
    fp = sum(1 for r in results if r['actual'] == 'safe' and r['predicted'] == 'fraud')
    tn = sum(1 for r in results if r['actual'] == 'safe' and r['predicted'] == 'safe')
    fn = sum(1 for r in results if r['actual'] == 'fraud' and r['predicted'] == 'safe')
    
    # 精确率、召回率、F1
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    
    # 误报率
    false_positive_rate = fp / (fp + tn) if (fp + tn) > 0 else 0
    
    return {
        'total': total,
        'correct': correct,
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1_score': f1_score,
        'false_positive_rate': false_positive_rate,
        'confusion_matrix': {'tp': tp, 'fp': fp, 'tn': tn, 'fn': fn}
    }

if __name__ == '__main__':
    results = evaluate()
    metrics = calculate_metrics(results)
    
    print("\n" + "="*50)
    print("评估结果")
    print("="*50)
    print(f"总测试数: {metrics['total']}")
    print(f"正确数: {metrics['correct']}")
    print(f"准确率: {metrics['accuracy']:.2%}")
    print(f"精确率: {metrics['precision']:.2%}")
    print(f"召回率: {metrics['recall']:.2%}")
    print(f"F1-score: {metrics['f1_score']:.2%}")
    print(f"误报率: {metrics['false_positive_rate']:.2%}")
    print("="*50)
    
    # 生成报告
    report = generate_evaluation_report(metrics, results)
    print("\n评估报告已保存到 evaluation_report.json")
