from fastapi import APIRouter, Header

from app.exceptions import ApiError
from app.schemas.account import GuestLoginRequest, UpdateAccountRequest, WechatLoginRequest, WechatPhoneRequest
from app.schemas.common import success
from app.services.account import bind_wechat_phone, create_guest_user, create_session, get_user_by_token, login_with_wechat, logout_session, update_account

router = APIRouter(prefix="/api", tags=["account"])


def _extract_token(authorization: str | None):
    if not authorization:
        raise ApiError(status_code=401, message="authorization required")
    scheme, _, token = authorization.partition(' ')
    if scheme.lower() != 'bearer' or not token:
        raise ApiError(status_code=401, message="invalid authorization header")
    return token


@router.post('/auth/guest')
def guest_login(req: GuestLoginRequest):
    user = create_guest_user(req.device_id, req.display_name)
    token, expires_at = create_session(user['id'], user['auth_provider'])
    return success({
        'token': token,
        'expires_at': expires_at,
        'user': user,
    })


@router.post('/auth/wechat/login')
def wechat_login(req: WechatLoginRequest):
    user = login_with_wechat(req.code, req.display_name, req.avatar_url)
    token, expires_at = create_session(user['id'], user['auth_provider'])
    return success({
        'token': token,
        'expires_at': expires_at,
        'user': user,
    })


@router.post('/auth/wechat/phone')
def wechat_phone(req: WechatPhoneRequest, authorization: str | None = Header(default=None)):
    token = _extract_token(authorization)
    user = get_user_by_token(token)
    if not user:
        raise ApiError(status_code=401, message='session expired')
    return success(bind_wechat_phone(user['id'], req.code))


@router.post('/auth/logout')
def logout(authorization: str | None = Header(default=None)):
    token = _extract_token(authorization)
    logout_session(token)
    return success()


@router.get('/account/me')
def get_me(authorization: str | None = Header(default=None)):
    token = _extract_token(authorization)
    user = get_user_by_token(token)
    if not user:
        raise ApiError(status_code=401, message='session expired')
    return success(user)


@router.put('/account/me')
def update_me(req: UpdateAccountRequest, authorization: str | None = Header(default=None)):
    token = _extract_token(authorization)
    user = get_user_by_token(token)
    if not user:
        raise ApiError(status_code=401, message='session expired')
    updated = update_account(user['id'], req.display_name, req.avatar_url)
    return success(updated)
