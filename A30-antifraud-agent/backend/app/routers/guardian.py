from fastapi import APIRouter, Header, Query
from app.exceptions import ApiError
from app.models.database import Guardian
from app.schemas.common import success
from app.schemas.guardian import GuardianCreateRequest, GuardianUpdateRequest
from app.services.account import require_account_user
from app.services.guardian import guardian_notifier
from app.services.storage import add_guardian, delete_guardian, get_guardians, get_risk_events, update_guardian

router = APIRouter(prefix="/api", tags=["guardian"])

@router.post("/guardian")
def add_new_guardian(req: GuardianCreateRequest | None = None,
                     name: str | None = Query(default=None),
                     phone: str | None = Query(default=None),
                     notify_level: str | None = Query(default=None),
                     authorization: str | None = Header(default=None)):
    if req is not None:
        payload = req
    else:
        payload = GuardianCreateRequest(
            name=name or "",
            phone=phone or "",
            notify_level=notify_level or "high"
        )

    user = require_account_user(authorization)
    guardian = Guardian(payload.name, payload.phone, payload.notify_level, user['id'])
    add_guardian(guardian, user['id'])
    return success({"id": guardian.id})


@router.put("/guardian/{guardian_id}")
def edit_guardian(guardian_id: int,
                  req: GuardianUpdateRequest | None = None,
                  name: str | None = Query(default=None),
                  phone: str | None = Query(default=None),
                  notify_level: str | None = Query(default=None),
                  authorization: str | None = Header(default=None)):
    if req is not None:
        payload = req
    else:
        payload = GuardianUpdateRequest(
            name=name or "",
            phone=phone or "",
            notify_level=notify_level or "high"
        )

    user = require_account_user(authorization)
    updated = update_guardian(guardian_id, payload.name, payload.phone, payload.notify_level, user['id'])
    if not updated:
        raise ApiError(status_code=404, message="guardian not found")

    return success({"id": guardian_id})


@router.delete("/guardian/{guardian_id}")
def remove_guardian(guardian_id: int, authorization: str | None = Header(default=None)):
    user = require_account_user(authorization)
    deleted = delete_guardian(guardian_id, user['id'])
    if not deleted:
        raise ApiError(status_code=404, message="guardian not found")
    return success({"id": guardian_id})


@router.get("/guardians")
def list_guardians(authorization: str | None = Header(default=None)):
    user = require_account_user(authorization)
    return success([
        {"id": g.id, "name": g.name, "phone": g.phone, "level": g.notify_level}
        for g in get_guardians(user['id'])
    ])


@router.get("/notifications")
def get_notifications(authorization: str | None = Header(default=None)):
    user = require_account_user(authorization)
    return success(guardian_notifier.get_notification_history(20, account_user_id=user['id']))


@router.get("/risk-events")
def list_risk_events(authorization: str | None = Header(default=None)):
    user = require_account_user(authorization)
    return success(get_risk_events(user['id'], 50))
