from fastapi import APIRouter, Header, Query

from app.schemas.chat import ChatRequest, CreateSessionRequest, SaveMessageRequest
from app.schemas.common import success
from app.services.account import require_account_user
from app.services.chat import chat_service
from app.services.chat_storage import clear_session_messages, create_session, delete_session, get_session_messages, get_user_sessions, save_message

router = APIRouter(prefix="/api", tags=["chat"])

@router.post("/chat")
def chat(req: ChatRequest | None = None,
         user_id: str | None = Query(default=None),
         message: str | None = Query(default=None),
         authorization: str | None = Header(default=None)):
    account_user = require_account_user(authorization)
    payload = req or ChatRequest(user_id=str(account_user['id']), message=message or "")
    payload.user_id = str(account_user['id'])
    response = chat_service.chat(payload.user_id, payload.message, payload.context)
    return success({"response": response})

@router.post("/chat/session")
def create_chat_session(req: CreateSessionRequest | None = None,
                        user_id: str | None = Query(default=None),
                        title: str = Query(default="新对话"),
                        authorization: str | None = Header(default=None)):
    account_user = require_account_user(authorization)
    payload = req or CreateSessionRequest(user_id=str(account_user['id']), title=title)
    session_id = create_session(account_user['id'], payload.title)
    return success({"session_id": session_id})

@router.get("/chat/sessions/{user_id}")
def list_chat_sessions(user_id: str, authorization: str | None = Header(default=None)):
    account_user = require_account_user(authorization)
    return success(get_user_sessions(account_user['id']))

@router.delete("/chat/session/{session_id}")
def remove_chat_session(session_id: int, authorization: str | None = Header(default=None)):
    account_user = require_account_user(authorization)
    deleted = delete_session(session_id, account_user['id'])
    return success({"deleted": deleted})

@router.delete("/chat/session/{session_id}/messages")
def clear_chat_session_messages(session_id: int, authorization: str | None = Header(default=None)):
    account_user = require_account_user(authorization)
    cleared = clear_session_messages(session_id, account_user['id'])
    return success({"cleared": cleared})

@router.get("/chat/session/{session_id}/messages")
def get_chat_messages(session_id: int, authorization: str | None = Header(default=None)):
    account_user = require_account_user(authorization)
    return success(get_session_messages(session_id, account_user['id']))

@router.post("/chat/session/{session_id}/message")
def add_chat_message(session_id: int,
                     req: SaveMessageRequest | None = None,
                     role: str | None = Query(default=None),
                     content: str | None = Query(default=None),
                     message_type: str = Query(default="text"),
                     file_name: str | None = Query(default=None),
                     file_url: str | None = Query(default=None),
                     authorization: str | None = Header(default=None)):
    payload = req or SaveMessageRequest(
        role=role or "user",
        content=content or "",
        message_type=message_type,
        file_name=file_name,
        file_url=file_url,
    )
    account_user = require_account_user(authorization)
    save_message(session_id, payload.role, payload.content, payload.message_type, payload.file_name, payload.file_url, account_user_id=account_user['id'])
    return success()
