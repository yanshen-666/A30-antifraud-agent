# -*- coding: utf-8 -*-
"""语音分析服务 - 使用阿里云 Paraformer SDK 进行转写并复用文本反诈分析链路"""
import os
from pathlib import Path

import dashscope
from dashscope.audio.asr import Recognition

from app import config
from app.services.analyzer import analyze_text_risk
from app.services.media_utils import cleanup_paths, get_wav_duration_seconds, normalize_audio_for_asr


class AudioProcessor:
    def __init__(self):
        self.model = config.ALIYUN_PARAFORMER_MODEL
        self.api_key = config.ALIYUN_PARAFORMER_API_KEY
        if self.api_key:
            dashscope.api_key = self.api_key

    def _detect_format(self, audio_path: str) -> str:
        suffix = Path(audio_path).suffix.lower().lstrip('.')
        if suffix in {"wav", "mp3", "m4a", "aac", "flac", "ogg", "amr"}:
            return suffix
        return "wav"

    def _clean_transcription(self, text: str) -> str:
        cleaned = " ".join((text or "").replace("\r", " ").replace("\n", " ").split())
        return cleaned.strip()

    def _segment_transcription(self, text: str) -> list[str]:
        normalized = text.replace("？", "。")\
            .replace("！", "。")\
            .replace("；", "。")\
            .replace(";", "。")\
            .replace("?", "。")\
            .replace("!", "。")
        segments = [segment.strip(" ，,。") for segment in normalized.split("。") if segment.strip(" ，,。")]
        return segments[:6]

    def _build_summary(self, result: dict, transcription: str) -> str:
        risk_label = {
            "high": "高风险",
            "medium": "中风险",
            "low": "低风险",
        }.get(result.get("risk_level"), "待确认")
        transcript_preview = transcription[:60] + ("…" if len(transcription) > 60 else "")
        scam_types = "、".join(result.get("scam_types", [])[:2]) or "未命中特定诈骗标签"
        return f"语音转写完成，当前判定为{risk_label}，风险分 {result.get('risk_score', 0)}。命中标签：{scam_types}。转写摘要：{transcript_preview}"

    def _extract_text_from_result(self, result) -> tuple[str, float | None, list[str], object]:
        if hasattr(result, "output"):
            raw_output = result.output
        elif isinstance(result, dict):
            raw_output = result.get("output")
        else:
            raw_output = None

        if raw_output is None:
            raw_output = result

        sentences = []
        text = ""
        confidence = None

        if hasattr(raw_output, "get"):
            sentence_payload = raw_output.get("sentence")
            sentences = sentence_payload if isinstance(sentence_payload, list) else []
            text = raw_output.get("text") or ""
            confidence = raw_output.get("confidence")
        else:
            sentence_payload = getattr(raw_output, "sentence", None)
            sentences = sentence_payload if isinstance(sentence_payload, list) else []
            text = getattr(raw_output, "text", "") or ""
            confidence = getattr(raw_output, "confidence", None)

        segments = []
        if isinstance(sentences, list):
            for sentence in sentences:
                if hasattr(sentence, "get"):
                    sentence_text = sentence.get("text", "")
                    if confidence is None:
                        confidence = sentence.get("confidence")
                else:
                    sentence_text = getattr(sentence, "text", "")
                    if confidence is None:
                        confidence = getattr(sentence, "confidence", None)
                cleaned = self._clean_transcription(sentence_text)
                if cleaned:
                    segments.append(cleaned)

        if not text and segments:
            text = " ".join(segments)

        return text, confidence, segments[:6], raw_output

    def transcribe(self, audio_path: str):
        """语音识别（阿里云 DashScope Paraformer SDK）"""
        if not self.api_key:
            return {"text": "", "success": False, "error": "未配置 DashScope / Paraformer API Key"}

        normalized_audio_path = None
        try:
            normalized_audio_path = normalize_audio_for_asr(audio_path)
            recognition = Recognition(
                model=self.model,
                format="wav",
                sample_rate=16000,
                language_hints=['zh', 'en'],
                callback=None,
            )
            result = recognition.call(normalized_audio_path)

            status_code = getattr(result, "status_code", None)
            if status_code and status_code != 200:
                message = getattr(result, "message", "") or getattr(result, "code", "") or str(result)
                return {
                    "text": "",
                    "success": False,
                    "error": f"DashScope SDK 调用失败: {status_code} {message}".strip(),
                    "raw_response": result,
                }

            text, confidence, transcript_segments, raw_output = self._extract_text_from_result(result)
            if not text:
                return {
                    "text": "",
                    "success": False,
                    "error": "返回结果中未包含有效转写文本",
                    "raw_response": raw_output,
                }

            cleaned_text = self._clean_transcription(text)
            if not transcript_segments:
                transcript_segments = self._segment_transcription(cleaned_text)

            return {
                "text": cleaned_text,
                "success": True,
                "confidence": confidence,
                "segments": transcript_segments,
                "raw_response": raw_output,
                "normalized_audio_path": normalized_audio_path,
            }
        except Exception as exc:
            return {"text": "", "success": False, "error": str(exc)}

    def analyze_audio(self, audio_path: str, user_profile: dict = None):
        """分析语音中的诈骗风险"""
        transcribe_result = self.transcribe(audio_path)
        normalized_audio_path = transcribe_result.get("normalized_audio_path")
        duration_seconds = get_wav_duration_seconds(normalized_audio_path) if normalized_audio_path else None
        filename = os.path.basename(audio_path)

        if not transcribe_result["success"]:
            cleanup_paths([path for path in [normalized_audio_path] if path])
            return {
                "risk_level": "low",
                "risk_score": 0,
                "scam_types": [],
                "evidence": ["语音识别失败", transcribe_result.get("error", "未知错误")],
                "advice": ["请检查音频文件格式", "建议优先上传 wav / mp3 / m4a 文件", "确认 DashScope Key 已正确配置并已安装 ffmpeg 后重试"],
                "transcription": "",
                "confidence": 0,
                "asr_provider": "aliyun-paraformer-sdk",
                "audio_duration_seconds": duration_seconds,
                "audio_filename": filename,
                "transcript_segments": [],
                "summary": "语音转写未成功，暂时无法进入完整反诈研判链路。",
                "suggested_actions": ["重新上传音频", "检查 ASR 配置"],
                "guardian_recommendation": False,
                "report_recommendation": False,
                "reasoning": transcribe_result.get("error", "语音识别失败")
            }

        text = transcribe_result["text"]
        result = analyze_text_risk(text, user_profile)
        result["transcription"] = text
        result["extracted_text"] = text
        result["confidence"] = transcribe_result.get("confidence", result.get("confidence", min(result.get("risk_score", 0) / 100, 0.95)))
        result["asr_provider"] = "aliyun-paraformer-sdk"
        result["audio_duration_seconds"] = duration_seconds
        result["audio_filename"] = filename
        result["transcript_segments"] = transcribe_result.get("segments", [])
        result["guardian_recommendation"] = result.get("risk_level") == "high" or result.get("risk_score", 0) >= 85
        result["report_recommendation"] = result.get("risk_level") in {"high", "medium"} or result.get("risk_score", 0) >= 60
        result["suggested_actions"] = [
            "建议生成正式安全报告" if result["report_recommendation"] else "可继续观察并保留记录",
            "建议进入监护联动" if result["guardian_recommendation"] else "暂不建议触发监护联动",
            "可结合历史事件与画像页继续复核"
        ]
        result["summary"] = self._build_summary(result, text)
        cleanup_paths([path for path in [normalized_audio_path] if path])
        return result


audio_processor = AudioProcessor()
