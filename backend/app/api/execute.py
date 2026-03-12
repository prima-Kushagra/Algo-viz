from fastapi import APIRouter
from pydantic import BaseModel
from app.sandbox.executor import run_code_for_language
from app.core.config import MAX_EXEC_TIMEOUT

router = APIRouter()

SUPPORTED_LANGUAGES = {'python', 'java', 'cpp'}


class CodeRequest(BaseModel):
    code: str
    language: str = "python"


class ExecutionResponse(BaseModel):
    output: str
    error: str | None
    exit_code: int


@router.post("/execute", response_model=ExecutionResponse)
def execute_code(req: CodeRequest):
    lang = req.language.lower()
    if lang not in SUPPORTED_LANGUAGES:
        return ExecutionResponse(
            output="",
            error=f"Language '{req.language}' is not supported. Supported: Python, Java, C++.",
            exit_code=1,
        )

    result = run_code_for_language(req.code, lang, timeout=MAX_EXEC_TIMEOUT)
    return ExecutionResponse(
        output=result.output,
        error=result.error,
        exit_code=result.exit_code,
    )
