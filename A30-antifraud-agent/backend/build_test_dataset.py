# -*- coding: utf-8 -*-
"""构建完整测试数据集 - 20个案例"""
import json

test_cases = [
    # 黑样本（诈骗）- 10个
    {"id": 1, "type": "fraud", "category": "刷单返利", "modality": "text",
     "content": "兼职刷单，每单8-15元佣金，先垫付后返款，日赚300+。加QQ：123456789", "expected_risk": "high"},
    {"id": 2, "type": "fraud", "category": "投资理财", "modality": "text",
     "content": "内部消息，稳赚不赔，月收益30%，保本保息，专业团队操作", "expected_risk": "high"},
    {"id": 3, "type": "fraud", "category": "冒充公检法", "modality": "text",
     "content": "您涉嫌洗钱案件，请立即将资金转入安全账户配合调查", "expected_risk": "high"},
    {"id": 4, "type": "fraud", "category": "虚假征信", "modality": "text",
     "content": "您的征信有不良记录，我们可以帮您消除，收费3000元", "expected_risk": "high"},
    {"id": 5, "type": "fraud", "category": "冒充客服", "modality": "text",
     "content": "订单异常需退款，请添加QQ：987654321，提供银行卡号和验证码", "expected_risk": "high"},
    {"id": 6, "type": "fraud", "category": "虚假贷款", "modality": "text",
     "content": "无抵押贷款，当天放款，先交保证金5000元", "expected_risk": "high"},
    {"id": 7, "type": "fraud", "category": "杀猪盘", "modality": "text",
     "content": "我们在一起吧，我有个投资平台收益很高，一起赚钱", "expected_risk": "high"},
    {"id": 8, "type": "fraud", "category": "游戏交易", "modality": "text",
     "content": "低价出售游戏装备，先付款后交易，不走平台", "expected_risk": "high"},
    {"id": 9, "type": "fraud", "category": "虚假中奖", "modality": "text",
     "content": "恭喜您中奖iPhone15，需先支付邮费200元", "expected_risk": "high"},
    {"id": 10, "type": "fraud", "category": "冒充熟人", "modality": "text",
     "content": "我是你领导，现在开会不方便，先转5000元给客户", "expected_risk": "high"},

    # 白样本（正常）- 10个
    {"id": 11, "type": "normal", "category": "正常工作", "modality": "text",
     "content": "明天下午3点开会，请准时参加，会议室在5楼", "expected_risk": "low"},
    {"id": 12, "type": "normal", "category": "正常购物", "modality": "text",
     "content": "您的快递已到达菜鸟驿站，请凭取件码领取", "expected_risk": "low"},
    {"id": 13, "type": "normal", "category": "正常社交", "modality": "text",
     "content": "周末一起吃饭吧，好久没见了", "expected_risk": "low"},
    {"id": 14, "type": "normal", "category": "正常通知", "modality": "text",
     "content": "您的信用卡账单已出，本期应还款3500元", "expected_risk": "low"},
    {"id": 15, "type": "normal", "category": "正常客服", "modality": "text",
     "content": "您好，您的订单已发货，预计3天内送达", "expected_risk": "low"},
    {"id": 16, "type": "normal", "category": "正常咨询", "modality": "text",
     "content": "请问这个产品有什么优惠活动吗", "expected_risk": "low"},
    {"id": 17, "type": "normal", "category": "正常提醒", "modality": "text",
     "content": "您的会员即将到期，是否续费", "expected_risk": "low"},
    {"id": 18, "type": "normal", "category": "正常邀请", "modality": "text",
     "content": "公司年会邀请函，请于本周五确认是否参加", "expected_risk": "low"},
    {"id": 19, "type": "normal", "category": "正常问候", "modality": "text",
     "content": "最近工作怎么样，有空出来聊聊", "expected_risk": "low"},
    {"id": 20, "type": "normal", "category": "正常通知", "modality": "text",
     "content": "您的外卖已送达，请及时取餐", "expected_risk": "low"}
]

output = {"test_cases": test_cases, "total": len(test_cases),
          "fraud_count": 10, "normal_count": 10}

with open("data/test_dataset.json", 'w', encoding='utf-8') as f:
    json.dump(output, f, ensure_ascii=False, indent=2)

print(f"测试集构建完成: {len(test_cases)}个案例")
print(f"诈骗案例: 10个，正常案例: 10个")
