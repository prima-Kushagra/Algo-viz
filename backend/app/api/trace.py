from fastapi import APIRouter
from pydantic import BaseModel
from app.tracer.tracer import Tracer, TraceStep
from app.core.config import MAX_EXEC_TIMEOUT

router = APIRouter()


class CodeRequest(BaseModel):
    code: str
    language: str = "python"
    max_steps: int = 1000


class StepModel(BaseModel):
    step: int
    line: int
    event: str
    function: str
    variables: dict
    return_value: object = None
    exception: str | None = None

    @classmethod
    def from_trace_step(cls, s: TraceStep) -> "StepModel":
        return cls(
            step=s.step,
            line=s.line,
            event=s.event,
            function=s.function,
            variables=s.variables,
            return_value=s.return_value,
            exception=s.exception,
        )


class TraceResponse(BaseModel):
    steps: list[StepModel]
    total_steps: int
    error: str | None


@router.post("/trace", response_model=TraceResponse)
def trace_code(req: CodeRequest):
    if req.language != "python":
        return TraceResponse(
            steps=[],
            total_steps=0,
            error=f"Language '{req.language}' is not supported yet.",
        )

    tracer = Tracer(
        source_lines=req.code.splitlines(),
        max_steps=min(req.max_steps, 2000),
    )
    steps, error = tracer.run(req.code)

    return TraceResponse(
        steps=[StepModel.from_trace_step(s) for s in steps],
        total_steps=len(steps),
        error=error,
    )
