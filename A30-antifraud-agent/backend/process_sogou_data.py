# -*- coding: utf-8 -*-
"""
搜狗反诈数据处理器
将下载的真实反诈数据转换为测试数据集
"""
import json
import re
import random

def load_sogou_data():
    """加载搜狗反诈数据"""
    datasets = []
    
    # 加载三个文件
    files = [
        "C:/Users/Administrator/Downloads/搜狗反诈.json",
        "C:/Users/Administrator/Downloads/搜狗-诈骗套路.json", 
        "C:/Users/Administrator/Downloads/搜狗诈骗预警.json"
    ]
    
    for file_path in files:
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                datasets.extend(data.get('source_data', []))
                print(f"[OK] 成功加载: {file_path}")
        except Exception as e:
            print(f"[ERR] 加载失败 {file_path}: {e}")
    
    return datasets

def extract_fraud_cases(data):
    """从数据中提取诈骗案例"""
    cases = []
    
    # 诈骗类型关键词映射
    fraud_patterns = {
        '投资理财诈骗': ['投资', '理财', '高收益', '稳赚', '回报率', '内幕消息', '炒股', '基金', '虚拟货币', '区块链'],
        '兼职刷单诈骗': ['刷单', '兼职', '返利', '佣金', '垫付', '任务'],
        '虚假贷款诈骗': ['贷款', '无抵押', '低利息', '放款', '保证金', '解冻费', '征信'],
        '冒充客服诈骗': ['客服', '退款', '退货', '赔偿', '订单异常', '快递'],
        '冒充公检法诈骗': ['公检法', '公安局', '检察院', '法院', '安全账户', '涉嫌犯罪', '通缉令'],
        '杀猪盘诈骗': ['网恋', '交友', '杀猪盘', '博彩', '赌博', '感情', '恋爱'],
        '游戏交易诈骗': ['游戏', '装备', '账号', '充值', '点券', '皮肤'],
        '虚假中奖诈骗': ['中奖', '领奖', '抽奖', '幸运用户', '免费'],
        '冒充熟人诈骗': ['熟人', '领导', '朋友', '借钱', '转账', '急用'],
        '裸聊诈骗': ['裸聊', '视频', '敲诈', '勒索'],
        '虚假征信诈骗': ['征信', '信用', '不良记录', '消除'],
        '其他诈骗': []
    }
    
    for item in data:
        title = item.get('title', '')
        content = item.get('content', '')
        
        # 提取案例描述
        # 寻找包含"案例"、"例如"、"典型"等关键词的段落
        paragraphs = content.split('\n')
        
        for para in paragraphs:
            # 清洗文本
            para = para.strip()
            if len(para) < 20 or len(para) > 500:
                continue
            
            # 判断是否为诈骗相关描述
            fraud_keywords = ['诈骗', '被骗', '损失', '转账', '汇款', '陷阱', '套路']
            if not any(kw in para for kw in fraud_keywords):
                continue
            
            # 识别诈骗类型
            fraud_type = '其他诈骗'
            for ftype, keywords in fraud_patterns.items():
                if any(kw in para for kw in keywords):
                    fraud_type = ftype
                    break
            
            cases.append({
                'type': 'fraud',
                'category': fraud_type,
                'title': title,
                'content': para,
                'source': '搜狗反诈数据'
            })
    
    return cases

def generate_normal_cases():
    """生成正常对话样本（基于真实场景）"""
    normal_cases = [
        {'type': 'normal', 'category': '日常对话', 'content': '明天中午一起吃饭吗？我知道一家新开的火锅店不错'},
        {'type': 'normal', 'category': '日常对话', 'content': '快递到了，放在门卫室了，记得去拿'},
        {'type': 'normal', 'category': '日常对话', 'content': '周末有空吗？想约你去看电影'},
        {'type': 'normal', 'category': '日常对话', 'content': '妈妈，我明天下午3点到家'},
        {'type': 'normal', 'category': '日常对话', 'content': '老板，这个月的工资什么时候发？'},
        {'type': 'normal', 'category': '日常对话', 'content': '你好，我是物业，您家的物业费该交了'},
        {'type': 'normal', 'category': '日常对话', 'content': '同学，你的书落在我这里了'},
        {'type': 'normal', 'category': '日常对话', 'content': '医生，我预约了明天上午的体检'},
        {'type': 'normal', 'category': '工作沟通', 'content': '这个方案客户已经确认了，可以开始执行'},
        {'type': 'normal', 'category': '工作沟通', 'content': '下午3点有个会议，记得准时参加'},
        {'type': 'normal', 'category': '亲友联系', 'content': '爸，我周末回家，想吃什么我给你带'},
        {'type': 'normal', 'category': '亲友联系', 'content': '姐，你上次借我的书我看完了，还给你'},
    ]
    return normal_cases

def create_test_dataset():
    """创建测试数据集"""
    print("=" * 60)
    print("Sogou Anti-Fraud Data Processor")
    print("=" * 60)
    
    # 加载数据
    print("\n[1/4] 加载搜狗反诈数据...")
    raw_data = load_sogou_data()
    print(f"共加载 {len(raw_data)} 条原始数据")
    
    # 提取诈骗案例
    print("\n[2/4] 提取诈骗案例...")
    fraud_cases = extract_fraud_cases(raw_data)
    print(f"提取到 {len(fraud_cases)} 条诈骗案例")
    
    # 统计各类型
    type_count = {}
    for case in fraud_cases:
        t = case['category']
        type_count[t] = type_count.get(t, 0) + 1
    
    print("\n诈骗类型分布:")
    for t, c in sorted(type_count.items(), key=lambda x: -x[1]):
        print(f"  {t}: {c}条")
    
    # 生成正常样本
    print("\n[3/4] 生成正常对话样本...")
    normal_cases = generate_normal_cases()
    print(f"生成 {len(normal_cases)} 条正常样本")
    
    # 合并并格式化
    print("\n[4/4] 生成测试数据集...")
    
    # 选择前20个诈骗案例（确保覆盖不同类型）
    selected_fraud = []
    type_seen = set()
    for case in fraud_cases:
        if case['category'] not in type_seen or len(selected_fraud) < 12:
            selected_fraud.append(case)
            type_seen.add(case['category'])
        if len(selected_fraud) >= 12:
            break
    
    # 选择8个正常样本
    selected_normal = normal_cases[:8]
    
    # 构建最终数据集
    test_cases = []
    
    # 添加诈骗样本
    for i, case in enumerate(selected_fraud, 1):
        test_cases.append({
            'id': i,
            'type': 'fraud',
            'category': case['category'],
            'modality': 'text',
            'content': case['content'],
            'expected_result': 'high',
            'source': case.get('source', '搜狗数据')
        })
    
    # 添加正常样本
    for i, case in enumerate(selected_normal, 13):
        test_cases.append({
            'id': i,
            'type': 'normal',
            'category': case['category'],
            'modality': 'text',
            'content': case['content'],
            'expected_result': 'low',
            'source': '模拟数据'
        })
    
    # 保存数据集
    dataset = {
        'test_cases': test_cases,
        'metadata': {
            'total': len(test_cases),
            'fraud_count': len(selected_fraud),
            'normal_count': len(selected_normal),
            'fraud_types': len(type_seen),
            'modalities': ['text'],
            'created_at': '2025-03-25',
            'data_source': '搜狗反诈数据 + 模拟数据'
        }
    }
    
    output_path = 'D:/projects/A30-antifraud-agent/data/test_dataset_sogou.json'
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(dataset, f, ensure_ascii=False, indent=2)
    
    print(f"\n[OK] 测试数据集已保存: {output_path}")
    print(f"  - 总样本数: {len(test_cases)}")
    print(f"  - 诈骗样本: {len(selected_fraud)} (覆盖{len(type_seen)}种类型)")
    print(f"  - 正常样本: {len(selected_normal)}")
    
    # 显示样本示例
    print("\n样本示例:")
    for case in test_cases[:3]:
        print(f"\n[{case['id']}] {case['category']}")
        print(f"  内容: {case['content'][:60]}...")
        print(f"  期望: {case['expected_result']}")
    
    return dataset

if __name__ == "__main__":
    create_test_dataset()
