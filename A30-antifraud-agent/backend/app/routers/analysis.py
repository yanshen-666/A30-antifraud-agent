from pathlib import Path
import shutil

from fastapi import APIRouter, File, Header, HTTPException, UploadFile

from app.models.database import DetectionRecord
from app.schemas.analyze import TextAnalyzeRequest
from app.schemas.common import success
from app.services.analyzer import analyze_text_risk
from app.services.audio import audio_processor
from app.services.account import require_account_user
from app.services.guardian import guardian_notifier
from app.services.image_multimodal import image_multimodal_processor
from app.services.storage import get_profile, save_detection, save_risk_event
from app.services.video_processor import video_processor

router = APIRouter(prefix="/api/analyze", tags=["analysis"])

UPLOAD_DIR = Path("temp/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
TEXT_FILE_EXTENSIONS = {".txt", ".md", ".log", ".json", ".csv"}


def _account_user(authorization: str | None):
    return require_account_user(authorization) if authorization else None


def _profile_dict(account_user_id: int | None = None):
    profile = get_profile(account_user_id)
    return {
        "age_group": profile.age_group,
        "occupation": profile.occupation,
        "risk_preference": profile.risk_preference,
    } if profile else None


def _finalize_detection(text: str, result: dict, source: str, account_user_id: int | None = None, source_filename: str | None = None, user_info: dict | None = None):
    record = DetectionRecord(text, result['risk_level'], result['risk_score'], result['scam_types'], result['evidence'], result['advice'])
    save_detection(record)

    guardian_result = None
    if guardian_notifier.should_notify(result['risk_level'], result['risk_score']):
        guardian_result = guardian_notifier.notify_guardians(result, account_user_id=account_user_id, user_info=user_info)
        result['guardian_notified'] = guardian_result

    save_risk_event(result, source=source, source_filename=source_filename, account_user_id=account_user_id, guardian_notification=guardian_result)
    return result


@router.post("/text")
def analyze_text(req: TextAnalyzeRequest, authorization: str | None = Header(default=None)):
    account_user = _account_user(authorization)
    account_user_id = account_user['id'] if account_user else None
    result = analyze_text_risk(req.text, _profile_dict(account_user_id))
    return success(_finalize_detection(req.text, result, source='text', account_user_id=account_user_id, user_info=account_user))


@router.post("/text-file")
async def analyze_text_file(file: UploadFile = File(...), authorization: str | None = Header(default=None)):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in TEXT_FILE_EXTENSIONS:
        raise HTTPException(status_code=400, detail="仅支持 txt、md、log、json、csv 文本文件")

    raw_content = await file.read()
    try:
        text = raw_content.decode("utf-8")
    except UnicodeDecodeError:
        text = raw_content.decode("gbk", errors="ignore")

    text = text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="上传文件内容为空")

    account_user = _account_user(authorization)
    account_user_id = account_user['id'] if account_user else None
    result = analyze_text_risk(text, _profile_dict(account_user_id))
    result["extracted_text"] = text
    result["uploaded_filename"] = file.filename or ""
    return success(_finalize_detection(text, result, source='text_file', source_filename=file.filename or '', account_user_id=account_user_id, user_info=account_user))


@router.post("/audio")
async def analyze_audio(file: UploadFile = File(...), authorization: str | None = Header(default=None)):
    file_path = UPLOAD_DIR / file.filename
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    try:
        account_user = _account_user(authorization)
        account_user_id = account_user['id'] if account_user else None
        result = audio_processor.analyze_audio(str(file_path), _profile_dict(account_user_id))
        transcript_text = result.get('transcription') or result.get('extracted_text') or ''
        return success(_finalize_detection(transcript_text, result, source='audio', source_filename=file.filename or '', account_user_id=account_user_id, user_info=account_user))
    finally:
        file_path.unlink(missing_ok=True)


@router.post("/image")
async def analyze_image(file: UploadFile = File(...), authorization: str | None = Header(default=None)):
    file_path = UPLOAD_DIR / file.filename
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    try:
        account_user = _account_user(authorization)
        account_user_id = account_user['id'] if account_user else None
        result = image_multimodal_processor.analyze_image(str(file_path), _profile_dict(account_user_id))
        source_text = result.get('extracted_text') or ''
        return success(_finalize_detection(source_text, result, source='image', source_filename=file.filename or '', account_user_id=account_user_id, user_info=account_user))
    finally:
        file_path.unlink(missing_ok=True)


@router.post("/video")
async def analyze_video(file: UploadFile = File(...), authorization: str | None = Header(default=None)):
    file_path = UPLOAD_DIR / file.filename
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    try:
        account_user = _account_user(authorization)
        account_user_id = account_user['id'] if account_user else None
        result = video_processor.analyze_video(str(file_path), _profile_dict(account_user_id))
        return success(_finalize_detection('', result, source='video', source_filename=file.filename or '', account_user_id=account_user_id, user_info=account_user))
    finally:
        file_path.unlink(missing_ok=True)
