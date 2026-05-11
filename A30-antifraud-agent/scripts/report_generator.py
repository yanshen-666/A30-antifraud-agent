# -*- coding: utf-8 -*-
"""
评估报告生成
"""
from datetime import datetime
import json

def generate_evaluation_report(metrics, results):
    """生成评估报告"""
    report = {
        "title": "A30反诈系统评估报告",
        "date": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "metrics": metrics,
        "details": results,
        "conclusion": get_conclusion(metrics)
    }
    
    # 保存报告
    with open('evaluation_report.json', 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    
    return report

def get_conclusion(metrics):
    """生成结论"""
    conclusions = []
    
    if metrics['accuracy'] >= 0.9:
        conclusions.append("✓ 准确率达标（>90%）")
    else:
        conclusions.append("✗ 准确率未达标")
    
    if metrics['false_positive_rate'] <= 0.05:
        conclusions.append("✓ 误报率达标（<5%）")
    else:
        conclusions.append("✗ 误报率偏高")
    
    if metrics['f1_score'] >= 0.85:
        conclusions.append("✓ F1-score表现优秀")
    
    return conclusions
