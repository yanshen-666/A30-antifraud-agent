# -*- coding: utf-8 -*-
"""
报告生成服务
"""
from datetime import datetime
from app.services.storage import get_recent_detections

class ReportGenerator:
    def generate_report(self, days: int = 7):
        """生成安全监测报告"""
        records = get_recent_detections(100)
        
        # 统计数据
        total = len(records)
        high_risk = len([r for r in records if r.risk_level == 'high'])
        medium_risk = len([r for r in records if r.risk_level == 'medium'])
        low_risk = len([r for r in records if r.risk_level == 'low'])
        
        # 诈骗类型统计
        scam_types = {}
        for r in records:
            for t in r.scam_types:
                scam_types[t] = scam_types.get(t, 0) + 1
        
        # 时间线
        timeline = [
            {
                "time": r.created_at.strftime("%Y-%m-%d %H:%M") if hasattr(r.created_at, 'strftime') else str(r.created_at)[:16],
                "risk": r.risk_level,
                "text": r.text[:50]
            }
            for r in records[:10]
        ]
        
        return {
            "title": "安全监测报告",
            "period": f"最近{days}天",
            "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "summary": {
                "total": total,
                "high_risk": high_risk,
                "medium_risk": medium_risk,
                "low_risk": low_risk
            },
            "scam_types": scam_types,
            "timeline": timeline,
            "advice": [
                "保持警惕，不轻信陌生人",
                "遇到可疑情况及时核实",
                "不要随意转账或提供验证码"
            ]
        }

report_generator = ReportGenerator()
