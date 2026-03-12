from fastapi import APIRouter
from pydantic import BaseModel
from app.tracer.tracer import Tracer, TraceStep
from app.tracer.dsa_detector import DSADetector, DSAEvent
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


class DSAEventModel(BaseModel):
    step: int
    line: int
    operation: str
    structure: str
    value: object = None
    index1: int | None = None
    index2: int | None = None

    @classmethod
    def from_dsa_event(cls, e: DSAEvent) -> "DSAEventModel":
        return cls(
            step=e.step,
            line=e.line,
            operation=e.operation,
            structure=e.structure,
            value=e.value,
            index1=e.index1,
            index2=e.index2,
        )


class TraceResponse(BaseModel):
    steps: list[StepModel]
    total_steps: int
    dsa_events: list[DSAEventModel]
    error: str | None


@router.post("/trace", response_model=TraceResponse)
def trace_code(req: CodeRequest):
    if req.language.lower() != "python":
        return TraceResponse(
            steps=[], total_steps=0, dsa_events=[],
            error=None,   # not an error — tracing is Python-only by design
        )

    tracer = Tracer(
        source_lines=req.code.splitlines(),
        max_steps=min(req.max_steps, 2000),
    )
    steps, error = tracer.run(req.code)

    detector = DSADetector()
    dsa_events = detector.detect(steps)

    return TraceResponse(
        steps=[StepModel.from_trace_step(s) for s in steps],
        total_steps=len(steps),
        dsa_events=[DSAEventModel.from_dsa_event(e) for e in dsa_events],
        error=error,
    )
