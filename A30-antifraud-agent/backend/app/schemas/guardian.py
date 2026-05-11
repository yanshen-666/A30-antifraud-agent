from pydantic import BaseModel

class GuardianCreateRequest(BaseModel):
    name: str
    phone: str
    notify_level: str

class GuardianUpdateRequest(BaseModel):
    name: str
    phone: str
    notify_level: str
