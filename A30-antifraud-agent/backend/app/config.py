# -*- coding: utf-8 -*-
"""配置文件"""
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / '.env')
load_dotenv(Path(__file__).resolve().parents[1] / '.env.local')

# Kimi API配置
KIMI_API_KEY = os.getenv("KIMI_API_KEY", "")
KIMI_BASE_URL = os.getenv("KIMI_BASE_URL", "https://api.moonshot.cn/v1")
KIMI_MODEL = os.getenv("KIMI_MODEL", "moonshot-v1-8k")  # 文本模型
KIMI_VISION_MODEL = os.getenv("KIMI_VISION_MODEL", "kimi-k2.5")  # 多模态模型（支持图片+视频）

# 备用 OpenAI / Whisper 配置
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")  # 如需图片分析可配置
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
WHISPER_API_KEY = os.getenv("WHISPER_API_KEY", "")  # 如需语音转写可配置

# 阿里云 Paraformer 语音识别配置
ALIYUN_PARAFORMER_API_KEY = os.getenv("ALIYUN_PARAFORMER_API_KEY") or os.getenv("DASHSCOPE_API_KEY", "") or "sk-f53eb35c54984731977e0011a3bdd22f"
ALIYUN_PARAFORMER_BASE_URL = os.getenv("ALIYUN_PARAFORMER_BASE_URL", "https://dashscope.aliyuncs.com/api/v1")
ALIYUN_PARAFORMER_MODEL = os.getenv("ALIYUN_PARAFORMER_MODEL", "paraformer-realtime-v2")
ALIYUN_PARAFORMER_FILE_URL = os.getenv("ALIYUN_PARAFORMER_FILE_URL", "https://dashscope.aliyuncs.com/api/v1/files")

# 微信小程序登录配置
WECHAT_APPID = os.getenv("WECHAT_APPID", "")
WECHAT_SECRET = os.getenv("WECHAT_SECRET", "")
