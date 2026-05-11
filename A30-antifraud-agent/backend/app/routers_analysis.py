from pathlib import Path
import shutil

from fastapi import APIRouter, File, UploadFile

from app.models.database import DetectionRecord
from app.schemas.analyze import TextAnalyzeRequest
from app.schemas.common import success
from app.services.analyzer import analyze_text_risk
from app.services.audio import audio_processor
from app.services.guardian import guardian_notifier
from app.services.image_multimodal import image_multimodal_processor
from app.services.storage import get_profile, save_detection
from app.services.video_processor import video_processor

router = APIRouter(prefix="/api/analyze", tags=["analysis"])

UPLOAD_DIR = Path("temp/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@router.post("/text")
def analyze_text(req: TextAnalyzeRequest):
    profile = get_profile()
    profile_dict = {
        "age_group": profile.age_group,
        "occupation": profile.occupation,
        "risk_preference": profile.risk_preference,
    } if profile else None
    result = analyze_text_risk(req.text, profile_dict)
    record = DetectionRecord(req.text, result['risk_level'], result['risk_score'], result['scam_types'], result['evidence'], result['advice'])
    save_detection(record)

    if guardian_notifier.should_notify(result['risk_level'], result['risk_score']):
        notify_result = guardian_notifier.notify_guardians(result)
        result['guardian_notified'] = notify_result

    return success(result)

@router.post("/audio")
async def analyze_audio(file: UploadFile = File(...)):
    file_path = UPLOAD_DIR / file.filename
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    try:
        profile = get_profile()
        profile_dict = {
            "age_group": profile.age_group,
            "occupation": profile.occupation,
            "risk_preference": profile.risk_preference,
        } if profile else None
        result = audio_processor.analyze_audio(str(file_path), profile_dict)
        record_text = result.get('transcription') or file.filename
        record = DetectionRecord(
            record_text,
            result['risk_level'],
            result['risk_score'],
            result.get('scam_types', []),
            result.get('evidence', []),
            result.get('advice', []),
        )
        save_detection(record)

        if guardian_notifier.should_notify(result['risk_level'], result['risk_score']):
            notify_result = guardian_notifier.notify_guardians(result)
            result['guardian_notified'] = notify_result

        return success(result)
    finally:
        file_path.unlink(missing_ok=True)

@router.post("/image")
async def analyze_image(file: UploadFile = File(...)):
    file_path = UPLOAD_DIR / file.filename
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    try:
        profile = get_profile()
        profile_dict = {"age_group": profile.age_group, "occupation": profile.occupation} if profile else None
        result = image_multimodal_processor.analyze_image(str(file_path), profile_dict)
        return success(result)
    finally:
        file_path.unlink(missing_ok=True)

@router.post("/video")
async def analyze_video(file: UploadFile = File(...)):
    file_path = UPLOAD_DIR / file.filename
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    try:
        profile = get_profile()
        profile_dict = {"age_group": profile.age_group, "occupation": profile.occupation} if profile else None
        result = video_processor.analyze_video(str(file_path), profile_dict)
        return success(result)
    finally:
        file_path.unlink(missing_ok=True)
