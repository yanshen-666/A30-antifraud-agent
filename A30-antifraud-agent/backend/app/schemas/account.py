from pydantic import BaseModel


class GuestLoginRequest(BaseModel):
    device_id: str | None = None
    display_name: str | None = None


class WechatLoginRequest(BaseModel):
    code: str
    display_name: str | None = None
    avatar_url: str | None = None


class UpdateAccountRequest(BaseModel):
    display_name: str
    avatar_url: str | None = None


class WechatPhoneRequest(BaseModel):
    code: str
