from pydantic import BaseModel

class ProfileCreateRequest(BaseModel):
    name: str = "默认配置"
    age_group: str
    occupation: str
    risk_preference: str

class ProfileSwitchRequest(BaseModel):
    profile_id: int
