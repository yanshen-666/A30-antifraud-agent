from fastapi import APIRouter, Query
from app.models.database import Guardian
from app.schemas.common import success
from app.schemas.guardian import GuardianCreateRequest
from app.services.guardian import guardian_notifier
from app.services.storage import add_guardian, get_guardians

router = APIRouter(prefix="/api", tags=["guardian"])

@router.post("/guardian")
def add_new_guardian(req: GuardianCreateRequest | None = None,
                     name: str | None = Query(default=None),
                     phone: str | None = Query(default=None),
                     notify_level: str | None = Query(default=None)):
    if req is not None:
        payload = req
    else:
        payload = GuardianCreateRequest(
            name=name or "",
            phone=phone or "",
            notify_level=notify_level or "high"
        )

    guardian = Guardian(payload.name, payload.phone, payload.notify_level)
    add_guardian(guardian)
    return success({"id": guardian.id})

@router.get("/guardians")
def list_guardians():
    return success([
        {"id": g.id, "name": g.name, "phone": g.phone, "level": g.notify_level}
        for g in get_guardians()
    ])

@router.get("/notifications")
def get_notifications():
    return success(guardian_notifier.get_notification_history(20))
