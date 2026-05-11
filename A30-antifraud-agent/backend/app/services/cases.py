# -*- coding: utf-8 -*-
SCAM_CASES = [
    {'id': 'case_001', 'type': '冒充公检法', 'keywords': ['公安局', '检察院', '涉嫌', '洗钱', '安全账户']},
    {'id': 'case_002', 'type': '刷单返利', 'keywords': ['刷单', '返利', '佣金', '垫付']},
    {'id': 'case_003', 'type': '冒充客服', 'keywords': ['客服', '退款', '理赔', '订单异常']},
    {'id': 'case_004', 'type': '虚假投资', 'keywords': ['投资', '理财', '高收益', '稳赚']},
    {'id': 'case_005', 'type': '冒充熟人', 'keywords': ['领导', '老板', '转账', '借钱']},
    {'id': 'case_006', 'type': '虚假征信', 'keywords': ['征信', '校园贷', '注销']},
]

def match_scam_type(text):
    return [c for c in SCAM_CASES if any(k in text for k in c["keywords"])]
