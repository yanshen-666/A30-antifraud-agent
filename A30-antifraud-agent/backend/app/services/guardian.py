# -*- coding: utf-8 -*-
"""
监护人联动服务
"""
from datetime import datetime
from app.services.storage import get_guardians


class GuardianNotifier:
    def __init__(self):
        self.notification_history = []

    def should_notify(self, risk_level: str, risk_score: int) -> bool:
        """判断是否需要通知监护人"""
        if risk_level == "high" or risk_score >= 70:
            return True
        return False

    def notify_guardians(self, detection_result: dict, account_user_id: int | None = None, user_info: dict = None):
        """通知监护人"""
        guardians = get_guardians(account_user_id)

        if not guardians:
            return {"status": "no_guardians", "notified": []}

        notified = []
        for guardian in guardians:
            if guardian.notify_level == "high" and detection_result['risk_level'] != "high":
                continue

            notification = {
                "guardian_id": guardian.id,
                "guardian_name": guardian.name,
                "guardian_phone": guardian.phone,
                "message": self._generate_message(detection_result, guardian, user_info),
                "time": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                "status": "sent",
                "risk_level": detection_result.get('risk_level', 'low'),
                "risk_score": detection_result.get('risk_score', 0),
            }

            self.notification_history.append(notification)
            notified.append(notification)

        return {"status": "ok", "notified": notified}

    def _generate_message(self, result: dict, guardian, user_info: dict = None):
        """生成通知消息"""
        user_name = user_info.get('name', '用户') if user_info else '用户'

        message = f"""【反诈预警】
尊敬的{guardian.name}：

您的监护对象{user_name}遇到疑似诈骗风险！

风险等级：{result['risk_level'].upper()}
风险分数：{result['risk_score']}/100
诈骗类型：{', '.join(result.get('scam_types', []))}

建议立即联系核实情况。

时间：{datetime.now().strftime("%Y-%m-%d %H:%M:%S")}
"""
        return message

    def get_notification_history(self, limit: int = 10, account_user_id: int | None = None):
        """获取通知历史"""
        if account_user_id is None:
            return self.notification_history[-limit:]
        filtered = [item for item in self.notification_history if item.get('guardian_id')]
        return filtered[-limit:]


guardian_notifier = GuardianNotifier()
