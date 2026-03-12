from fastapi import APIRouter
from pydantic import BaseModel
from app.sandbox.executor import run_code
from app.core.config import MAX_EXEC_TIMEOUT

router = APIRouter()


class CodeRequest(BaseModel):
    code: str
    language: str = "python"


class ExecutionResponse(BaseModel):
    output: str
    error: str | None
    exit_code: int


@router.post("/execute", response_model=ExecutionResponse)
def execute_code(req: CodeRequest):
    if req.language != "python":
        return ExecutionResponse(
            output="",
            error=f"Language '{req.language}' is not supported yet.",
            exit_code=1,
        )

    result = run_code(req.code, timeout=MAX_EXEC_TIMEOUT)
    return ExecutionResponse(
        output=result.output,
        error=result.error,
        exit_code=result.exit_code,
    )
