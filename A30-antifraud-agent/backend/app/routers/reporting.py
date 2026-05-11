from fastapi import APIRouter, Query

from app.exceptions import ApiError
from app.schemas.common import success
from app.schemas.reporting import CaseCreateRequest, ImageCaseCreateRequest, KnowledgeCreateRequest
from app.services.image_cases import image_case_manager
from app.services.knowledge import knowledge_manager
from app.services.knowledge_evolution import knowledge_evolution
from app.services.rag import retriever
from app.services.report import report_generator
from app.services.storage import get_recent_detections

router = APIRouter(prefix="/api", tags=["reporting"])

@router.get("/history")
def get_history():
    records = get_recent_detections(20)
    return success([
        {
            "time": r.created_at.strftime("%Y-%m-%d %H:%M") if hasattr(r.created_at, 'strftime') else str(r.created_at)[:16],
            "text": r.text[:50],
            "risk": r.risk_level,
            "score": r.risk_score,
        }
        for r in records
    ])

@router.get("/stats")
def get_stats():
    records = get_recent_detections(100)
    total = len(records)
    high_risk = len([r for r in records if r.risk_level == 'high'])
    medium_risk = len([r for r in records if r.risk_level == 'medium'])
    safe = len([r for r in records if r.risk_level == 'low'])
    return success({"total": total, "high_risk": high_risk, "medium_risk": medium_risk, "safe": safe})

@router.get("/report")
def generate_report(days: int = 7):
    report = report_generator.generate_report(days)
    return success(report)

@router.get("/cases")
def get_cases():
    cases = knowledge_manager.get_all_cases()
    return success(cases)

@router.post("/cases")
def add_case(req: CaseCreateRequest | None = None,
             title: str | None = Query(default=None),
             type: str | None = Query(default=None),
             keywords: str | None = Query(default=None),
             features: str | None = Query(default=None),
             description: str | None = Query(default=None)):
    if req is not None:
        case = {
            "title": req.title,
            "type": req.type,
            "keywords": req.keywords,
            "features": req.features,
            "description": req.description,
        }
    else:
        case = {
            "title": title or "",
            "type": type or "",
            "keywords": keywords.split(',') if keywords else [],
            "features": features or "",
            "description": description or "",
        }
    result = knowledge_manager.add_case(case)
    return success(result)

@router.delete("/cases/{case_id}")
def delete_case(case_id: int):
    deleted = knowledge_manager.delete_case(case_id)
    if not deleted:
        raise ApiError(status_code=404, message="case not found")
    return success()

@router.get("/image-cases")
def get_image_cases():
    cases = image_case_manager.get_all_cases()
    return success(cases)

@router.post("/image-cases")
def add_image_case(req: ImageCaseCreateRequest | None = None,
                   title: str | None = Query(default=None),
                   type: str | None = Query(default=None),
                   description: str | None = Query(default=None),
                   keywords: str | None = Query(default=None),
                   risk_indicators: str | None = Query(default=None),
                   example_text: str | None = Query(default=None)):
    if req is not None:
        case_data = {
            "title": req.title,
            "type": req.type,
            "description": req.description,
            "keywords": req.keywords,
            "risk_indicators": req.risk_indicators,
            "example_text": req.example_text,
        }
    else:
        case_data = {
            "title": title or "",
            "type": type or "",
            "description": description or "",
            "keywords": keywords.split(',') if keywords else [],
            "risk_indicators": risk_indicators.split(',') if risk_indicators else [],
            "example_text": example_text or "",
        }
    result = image_case_manager.add_case(case_data)
    return success(result)

@router.delete("/image-cases/{case_id}")
def delete_image_case(case_id: int):
    deleted = image_case_manager.delete_case(case_id)
    if not deleted:
        raise ApiError(status_code=404, message="image case not found")
    return success()

@router.get("/knowledge/stats")
def get_knowledge_stats():
    stats = retriever.get_statistics()
    return success(stats)

@router.post("/knowledge/add")
def add_knowledge(req: KnowledgeCreateRequest | None = None,
                  title: str | None = Query(default=None),
                  content: str | None = Query(default=None),
                  source: str = Query(default="手动添加")):
    payload = req or KnowledgeCreateRequest(title=title or "", content=content or "", source=source)
    result = knowledge_evolution.add_new_case({
        "title": payload.title,
        "content": payload.content,
        "type": "fraud",
        "source": payload.source,
    })
    return success(result)
