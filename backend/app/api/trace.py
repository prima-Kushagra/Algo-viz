# Placeholder – full implementation in Phase 3
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class CodeRequest(BaseModel):
    code: str
    language: str = "python"


@router.post("/trace")
def trace_code(req: CodeRequest):
    return {"steps": [], "message": "Tracer – Phase 3"}
