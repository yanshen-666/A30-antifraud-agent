from pydantic import BaseModel

class CaseCreateRequest(BaseModel):
    title: str
    type: str
    keywords: list[str]
    features: str
    description: str

class ImageCaseCreateRequest(BaseModel):
    title: str
    type: str
    description: str
    keywords: list[str]
    risk_indicators: list[str]
    example_text: str

class KnowledgeCreateRequest(BaseModel):
    title: str
    content: str
    source: str = "手动添加"
