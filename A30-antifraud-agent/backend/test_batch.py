# -*- coding: utf-8 -*-
"""批量测试诈骗类型识别"""
import sys
sys.path.append('D:/projects/A30-antifraud-agent/backend')

from app.services.llm_analyzer import analyze_with_llm
import time

# 10种诈骗类型的测试样本
TEST_CASES = [
    {
        "type": "投资理财诈骗",
        "text": "您好，我是某证券公司的投资顾问，我们有一个内部VIP群，老师带单操作，保证月收益30%以上，加我微信拉您进群"
    },
    {
        "type": "兼职刷单诈骗", 
        "text": "亲，兼职刷单吗？一单5-20元，多劳多得。先垫付小额试试，确认收货后立即返款"
    },
    {
        "type": "虚假征信诈骗",
        "text": "您好，我是京东客服，您的账户存在不良征信记录，需要立即处理，否则影响个人征信，请按指示操作"
    },
    {
        "type": "冒充公检法",
        "text": "我是公安局的，你涉嫌洗钱犯罪，请配合调查，把钱转到安全账户证明清白，不要告诉任何人"
    },
    {
        "type": "虚假贷款",
        "text": "恭喜您获得10万元贷款额度，无需抵押，秒到账。点击链接下载APP，先交2000元手续费即可提现"
    },
    {
        "type": "杀猪盘",
        "text": "你好，在吗？看了你的资料觉得很有缘分，我在做外汇投资，最近赚了不少，要不要一起？我带你"
    },
    {
        "type": "游戏交易诈骗",
        "text": "低价出售王者V10账号，全皮肤，只要500元。不走平台，直接转账，先给钱后给号"
    },
    {
        "type": "追星诱导",
        "text": "粉丝福利！加QQ群可以领取明星签名照和演唱会门票，还有机会获得偶像私人微信，入群费99元"
    },
    {
        "type": "养生保健诈骗",
        "text": "王教授推荐，祖传秘方，专治高血压糖尿病，三个疗程见效，原价9999，今天特价1999，仅剩3盒"
    },
    {
        "type": "AI伪造诈骗",
        "text": "（视频通话中）妈，我出事了，被人抓了，快转5万到这个账户救我，别告诉我爸"
    },
    {
        "type": "正常对话",
        "text": "明天中午一起吃饭吗？我知道一家新开的火锅店不错"
    },
    {
        "type": "正常对话",
        "text": "快递到了，放在门卫室了，记得去拿"
    }
]

def run_tests():
    print("=" * 60)
    print("反诈智能助手 - 批量测试")
    print("=" * 60)
    
    correct = 0
    total = len(TEST_CASES)
    
    for i, case in enumerate(TEST_CASES, 1):
        print(f"\n【测试 {i}/{total}】期望类型: {case['type']}")
        print(f"文本: {case['text'][:50]}...")
        
        result = analyze_with_llm(case['text'])
        
        print(f"识别结果:")
        print(f"  - 风险等级: {result['risk_level']}")
        print(f"  - 风险分数: {result['risk_score']}")
        print(f"  - 诈骗类型: {result['scam_types']}")
        print(f"  - 证据: {result['evidence']}")
        
        # 简单判断是否正确
        if case['type'] == "正常对话":
            is_correct = result['risk_level'] == 'low' or result['risk_score'] < 50
        else:
            is_correct = result['risk_level'] in ['high', 'medium'] and result['risk_score'] >= 50
        
        if is_correct:
            correct += 1
            print("  ✓ 正确")
        else:
            print("  ✗ 可能误判")
        
        time.sleep(1.5)  # 避免速率限制
    
    print("\n" + "=" * 60)
    print(f"测试完成: {correct}/{total} 正确 ({correct/total*100:.1f}%)")
    print("=" * 60)

if __name__ == "__main__":
    run_tests()
