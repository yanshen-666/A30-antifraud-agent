# -*- coding: utf-8 -*-
import sys
sys.stdout.reconfigure(encoding="utf-8")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.exceptions import install_exception_handlers
from app.routers.account import router as account_router
from app.routers.analysis import router as analysis_router
from app.routers.chat import router as chat_router
from app.routers.guardian import router as guardian_router
from app.routers.profile import router as profile_router
from app.routers.reporting import router as reporting_router
from app.schemas.common import success

app = FastAPI(title="AntiFraud API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
install_exception_handlers(app)

app.include_router(account_router)
app.include_router(analysis_router)
app.include_router(profile_router)
app.include_router(guardian_router)
app.include_router(chat_router)
app.include_router(reporting_router)

@app.get("/health")
def health():
    return success({"status": "ok"})

@app.get("/api/performance")
def get_performance():
    return success({
        "avg_response_time": 0.5,
        "total_requests": 100,
        "cache_hit_rate": 0.3,
    })

@app.delete("/api/chat/{user_id}")
def clear_chat(user_id: str):
    from app.services.chat import chat_service
    if user_id not in chat_service.conversations:
        return success({"cleared": False})
    chat_service.clear_history(user_id)
    return success({"cleared": True})
