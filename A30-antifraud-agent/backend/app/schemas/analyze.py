# -*- coding: utf-8 -*-
from pydantic import BaseModel

class TextAnalyzeRequest(BaseModel):
    text: str

class AudioAnalyzeRequest(BaseModel):
    audio_text: str

class RiskResult(BaseModel):
    risk_level: str
    risk_score: int
    scam_types: list[str]
    evidence: list[str]
    advice: list[str]
