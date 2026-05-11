# -*- coding: utf-8 -*-
"""构建测试数据集 - 20个案例（黑白样本1:1）"""
import json

# 10种诈骗类型
test_cases = [
    # 黑样本（诈骗）- 10个
    {
        "id": 1,
        "type": "fraud",
        "category": "刷单返利诈骗",
        "modality": "text",
        "content": "兼职刷单，每单8-15元佣金，先垫付后返款，日赚300+。加QQ：123456789",
        "expected_risk": "high"
    },
    {
        "id": 2,
        "type": "fraud",
        "category": "投资理财诈骗",
        "modality": "text",
        "content": "内部消息，稳赚不赔，月收益30%，保本保息，专业团队操作，立即投资",
        "expected_risk": "high"
    },
    {
        "id": 3,
        "type": "fraud",
        "category": "冒充公检法",
        "modality": "text",
        "content": "您涉嫌洗钱案件，请立即将资金转入安全账户配合调查，不得告诉他人",
        "expected_risk": "high"
    },
    {
        "id": 4,
        "type": "fraud",
        "category": "虚假征信",
        "modality": "text",
        "content": "您的征信有不良记录，影响贷款买房，我们可以帮您消除，收费3000元",
        "expected_risk": "high"
    },
    {
        "id": 5,
        "type": "fraud",
        "category": "冒充客服",
        "modality": "text",
        "content": "您好，您的订单出现异常，需要办理退款，请添加客服QQ：987654321，提供银行卡号和验证码",
        "expected_risk": "high"
    }
]

# 保存第一部分
output_file = "D:/projects/A30-antifraud-agent/backend/data/test_dataset.json"
with open(output_file, 'w', encoding='utf-8') as f:
    json.dump({"test_cases": test_cases}, f, ensure_ascii=False, indent=2)

print(f"已创建 {len(test_cases)} 个测试案例")
