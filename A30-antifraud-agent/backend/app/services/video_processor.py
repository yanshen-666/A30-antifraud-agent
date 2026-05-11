# -*- coding: utf-8 -*-
"""视频反诈识别服务"""
from pathlib import Path
from statistics import mean

from app.services.kimi_vision_client import kimi_vision_client
from app.services.media_utils import cleanup_paths, extract_video_frames, parse_json_payload
from app.services.rag import retriever


class VideoProcessor:
    def analyze_video(self, video_path: str, user_profile: dict = None):
        """分析视频内容"""
        frame_paths = []
        cleanup_targets: list[str] = []
        try:
            prompt = self._build_prompt(user_profile)
            frame_paths = extract_video_frames(video_path, max_frames=3)
            if not frame_paths:
                return {
                    "risk_level": "low",
                    "risk_score": 0,
                    "scam_types": [],
                    "evidence": ["未能从视频中提取有效帧"],
                    "advice": ["请确认视频格式受支持并已安装 ffmpeg"]
                }

            cleanup_targets = [*frame_paths, str(Path(frame_paths[0]).parent)]
            frame_results = []
            for index, frame_path in enumerate(frame_paths, start=1):
                response = kimi_vision_client.analyze_image(frame_path, prompt)
                parsed = self._parse_response(response)
                parsed["frame_index"] = index
                frame_results.append(parsed)

            result = self._merge_results(frame_results)
            if result.get('scam_types'):
                similar = retriever.search(' '.join(result['scam_types']), top_k=3)
                result['similar_cases'] = [{"title": c.get('title', '')} for c in similar]

            result['video_analyzed'] = True
            result['analyzed_frames'] = len(frame_results)
            return result
        except Exception as e:
            return {"risk_level": "low", "risk_score": 0, "scam_types": [],
                    "evidence": [f"分析失败: {str(e)}"], "advice": ["请重新上传并确认已安装 ffmpeg"]}
        finally:
            cleanup_paths(cleanup_targets)

    def _build_prompt(self, user_profile: dict = None):
        """构建prompt"""
        profile_text = f"\n用户画像：{user_profile}" if user_profile else ""
        return f"""分析这个视频帧是否存在诈骗风险。

重点关注：
1. 画面中的聊天、页面、文案是否涉及投资理财、刷单返利
2. 是否出现转账、支付、收款码等金融操作
3. 是否存在冒充官方、客服、公检法的信息
4. 是否有诱导下载、加群、私聊、点击链接等话术
5. 如果当前帧无法完整判断，请基于可见线索给出谨慎判断
{profile_text}

严格按JSON格式输出：
{{
    "risk_level": "low/medium/high",
    "risk_score": 0-100,
    "fraud_types": ["类型"],
    "evidence": ["证据"],
    "advice": ["建议"]
}}"""

    def _parse_response(self, response: str):
        """解析响应"""
        try:
            result = parse_json_payload(response)
            return {
                "risk_level": result.get("risk_level", "low"),
                "risk_score": result.get("risk_score", 0),
                "scam_types": result.get("fraud_types", []),
                "evidence": result.get("evidence", []),
                "advice": result.get("advice", [])
            }
        except Exception:
            return {"risk_level": "low", "risk_score": 0, "scam_types": [],
                    "evidence": ["解析失败"], "advice": ["请重新分析"]}

    def _merge_results(self, frame_results: list[dict]):
        risk_priority = {"low": 0, "medium": 1, "high": 2}
        top_level = max(frame_results, key=lambda item: risk_priority.get(item.get("risk_level", "low"), 0)).get("risk_level", "low")
        risk_score = round(mean([max(0, min(100, int(item.get("risk_score", 0)))) for item in frame_results]))

        scam_types: list[str] = []
        evidence: list[str] = []
        advice: list[str] = []
        for item in frame_results:
            for scam_type in item.get("scam_types", []):
                if scam_type not in scam_types:
                    scam_types.append(scam_type)
            for entry in item.get("evidence", []):
                tagged = f"第{item.get('frame_index', 0)}帧：{entry}"
                if tagged not in evidence:
                    evidence.append(tagged)
            for tip in item.get("advice", []):
                if tip not in advice:
                    advice.append(tip)

        if not advice:
            advice = ["建议结合关键帧复核", "必要时导出报告进一步留证"]

        return {
            "risk_level": top_level,
            "risk_score": risk_score,
            "scam_types": scam_types,
            "evidence": evidence[:6],
            "advice": advice[:4],
        }


video_processor = VideoProcessor()
