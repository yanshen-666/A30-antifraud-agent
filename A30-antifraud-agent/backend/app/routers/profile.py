from fastapi import APIRouter, Header, Query
from app.exceptions import ApiError
from app.models.database import UserProfile
from app.schemas.common import success
from app.schemas.profile import ProfileCreateRequest, ProfileSwitchRequest
from app.services.account import require_account_user
from app.services.storage import delete_profile, get_all_profiles, get_profile, save_profile, set_current_profile

router = APIRouter(prefix="/api", tags=["profile"])

@router.post("/profile")
def update_profile(req: ProfileCreateRequest | None = None,
                   age_group: str | None = Query(default=None),
                   occupation: str | None = Query(default=None),
                   risk_preference: str | None = Query(default=None),
                   name: str = Query(default="默认配置"),
                   authorization: str | None = Header(default=None)):
    if req is not None:
        payload = req
    else:
        payload = ProfileCreateRequest(
            name=name,
            age_group=age_group or "student",
            occupation=occupation or "student",
            risk_preference=risk_preference or "medium"
        )

    user = require_account_user(authorization)
    profile = UserProfile(payload.age_group, payload.occupation, payload.risk_preference, user['id'])
    profile.name = payload.name
    save_profile(profile, user['id'])
    return success({"id": profile.id})

@router.get("/profile")
def get_user_profile(authorization: str | None = Header(default=None)):
    user = require_account_user(authorization)
    profile = get_profile(user['id'])
    if not profile:
        return success(None)
    return success({
        "id": profile.id,
        "name": getattr(profile, 'name', '默认配置'),
        "age_group": profile.age_group,
        "occupation": profile.occupation,
        "risk_preference": profile.risk_preference,
    })

@router.get("/profiles")
def list_profiles(authorization: str | None = Header(default=None)):
    user = require_account_user(authorization)
    profiles = get_all_profiles(user['id'])
    return success([
        {
            "id": p.id,
            "name": getattr(p, 'name', '默认配置'),
            "age_group": p.age_group,
            "occupation": p.occupation,
            "risk_preference": p.risk_preference,
        }
        for p in profiles
    ])

@router.post("/profile/switch")
def switch_profile(req: ProfileSwitchRequest | None = None,
                   profile_id: int | None = Query(default=None),
                   authorization: str | None = Header(default=None)):
    target_profile_id = req.profile_id if req is not None else profile_id
    if target_profile_id is None:
        raise ApiError(status_code=400, message="profile_id is required")
    user = require_account_user(authorization)
    set_current_profile(target_profile_id, user['id'])
    return success()

@router.delete("/profile/{profile_id}")
def remove_profile(profile_id: int, authorization: str | None = Header(default=None)):
    user = require_account_user(authorization)
    deleted = delete_profile(profile_id, user['id'])
    if not deleted:
        raise ApiError(status_code=404, message="profile not found")
    return success()
