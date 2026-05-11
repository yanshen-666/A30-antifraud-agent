# -*- coding: utf-8 -*-
"""聊天服务"""
import json

from app.prompts.fraud_detection import CHAT_PROMPT
from app.services.kimi_client import kimi_client


class ChatService:
    def __init__(self):
        self.conversations = {}

    def _build_context_message(self, context: dict | None):
        if not context:
            return None

        latest_transcription = (context.get("latest_transcription") or "").strip()
        latest_audio_filename = (context.get("latest_audio_filename") or "").strip()
        latest_analysis = context.get("latest_analysis") or {}
        if not latest_transcription and not latest_analysis:
            return None

        risk_level = latest_analysis.get("risk_level", "unknown")
        risk_score = latest_analysis.get("risk_score", 0)
        scam_types = "、".join(latest_analysis.get("scam_types", [])) or "未命中"
        evidence = latest_analysis.get("evidence", [])[:3]
        advice = latest_analysis.get("advice", [])[:3]

        parts = ["以下是当前会话最近一次多模态分析上下文，请基于这些内容回答用户后续问题，不要把音频文件泛化为普通可疑附件："]
        if latest_audio_filename:
            parts.append(f"音频文件：{latest_audio_filename}")
        if latest_transcription:
            parts.append(f"音频转写：{latest_transcription}")
        parts.append(f"风险等级：{risk_level}")
        parts.append(f"风险分：{risk_score}")
        parts.append(f"命中标签：{scam_types}")
        if evidence:
            parts.append("关键证据：" + "；".join(evidence))
        if advice:
            parts.append("处置建议：" + "；".join(advice))
        return {"role": "system", "content": "\n".join(parts)}

    def chat(self, user_id: str, message: str, context: dict | None = None):
        """多轮对话"""
        if user_id not in self.conversations:
            self.conversations[user_id] = [
                {"role": "system", "content": CHAT_PROMPT}
            ]

        context_message = self._build_context_message(context)
        if context_message:
            self.conversations[user_id] = [self.conversations[user_id][0]] + [
                item for item in self.conversations[user_id][1:]
                if not (item.get("role") == "system" and str(item.get("content", "")).startswith("以下是当前会话最近一次多模态分析上下文"))
            ]
            self.conversations[user_id].append(context_message)

        self.conversations[user_id].append({"role": "user", "content": message})

        if len(self.conversations[user_id]) > 20:
            self.conversations[user_id] = self.conversations[user_id][:1] + self.conversations[user_id][-19:]

        response = kimi_client.chat(self.conversations[user_id], temperature=0.7)
        self.conversations[user_id].append({"role": "assistant", "content": response})
        return response

    def clear_history(self, user_id: str):
        """清除对话历史"""
        if user_id in self.conversations:
            del self.conversations[user_id]


chat_service = ChatService()
