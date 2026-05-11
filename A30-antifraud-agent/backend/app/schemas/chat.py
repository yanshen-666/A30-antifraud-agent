from pydantic import BaseModel
from typing import Any

class ChatRequest(BaseModel):
    user_id: str
    message: str
    context: dict[str, Any] | None = None

class CreateSessionRequest(BaseModel):
    user_id: str
    title: str = "新对话"

class SaveMessageRequest(BaseModel):
    role: str
    content: str
    message_type: str = "text"
    file_name: str | None = None
    file_url: str | None = None
