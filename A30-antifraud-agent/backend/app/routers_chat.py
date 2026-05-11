from fastapi import APIRouter, Query
from app.schemas.chat import ChatRequest, CreateSessionRequest, SaveMessageRequest
from app.schemas.common import success
from app.services.chat import chat_service
from app.services.chat_storage import create_session, get_session_messages, get_user_sessions, save_message

router = APIRouter(prefix="/api", tags=["chat"])

@router.post("/chat")
def chat(req: ChatRequest | None = None,
         user_id: str | None = Query(default=None),
         message: str | None = Query(default=None)):
    payload = req or ChatRequest(user_id=user_id or "", message=message or "")
    response = chat_service.chat(payload.user_id, payload.message)
    return success({"response": response})

@router.post("/chat/session")
def create_chat_session(req: CreateSessionRequest | None = None,
                        user_id: str | None = Query(default=None),
                        title: str = Query(default="新对话")):
    payload = req or CreateSessionRequest(user_id=user_id or "", title=title)
    session_id = create_session(payload.user_id, payload.title)
    return success({"session_id": session_id})

@router.get("/chat/sessions/{user_id}")
def list_chat_sessions(user_id: str):
    return success(get_user_sessions(user_id))

@router.get("/chat/session/{session_id}/messages")
def get_chat_messages(session_id: int):
    return success(get_session_messages(session_id))

@router.post("/chat/session/{session_id}/message")
def add_chat_message(session_id: int,
                     req: SaveMessageRequest | None = None,
                     role: str | None = Query(default=None),
                     content: str | None = Query(default=None),
                     message_type: str = Query(default="text"),
                     file_name: str | None = Query(default=None),
                     file_url: str | None = Query(default=None)):
    payload = req or SaveMessageRequest(
        role=role or "user",
        content=content or "",
        message_type=message_type,
        file_name=file_name,
        file_url=file_url,
    )
    save_message(session_id, payload.role, payload.content, payload.message_type, payload.file_name, payload.file_url)
    return success()
