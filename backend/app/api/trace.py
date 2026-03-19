from fastapi import APIRouter
from pydantic import BaseModel
from app.tracer.tracer import Tracer, TraceStep
from app.tracer.java_tracer import trace_java
from app.tracer.dsa_detector import DSADetector, DSAEvent
from app.tracer.code_events import CodeEvent
from app.tracer.event_processor import EventProcessor, VizEvent
from app.tracer.advanced_detector import AdvancedDSADetector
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
    changed_variables: dict = {}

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
            changed_variables=getattr(s, "changed_variables", {}),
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


class CodeEventModel(BaseModel):
    step: int
    line: int
    operation: str
    target: str
    old_value: object = None
    new_value: object = None
    details: dict = {}

    @classmethod
    def from_code_event(cls, e: CodeEvent) -> "CodeEventModel":
        return cls(
            step=e.step,
            line=e.line,
            operation=e.operation,
            target=e.target,
            old_value=e.old_value,
            new_value=e.new_value,
            details=e.details,
        )


class VizEventModel(BaseModel):
    step: int
    line: int
    type: str
    structure: str
    payload: dict = {}

    @classmethod
    def from_viz_event(cls, e: VizEvent) -> "VizEventModel":
        return cls(
            step=e.step,
            line=e.line,
            type=e.type,
            structure=e.structure,
            payload=e.payload,
        )


class TraceResponse(BaseModel):
    steps: list[StepModel]
    total_steps: int
    dsa_events: list[DSAEventModel]
    code_events: list[CodeEventModel] = []
    viz_events: list[VizEventModel] = []
    error: str | None


@router.post("/trace", response_model=TraceResponse)
def trace_code(req: CodeRequest):
    if len(req.code) > MAX_EXEC_TIMEOUT * 10000:  # ~100KB at 10s timeout
        return TraceResponse(steps=[], total_steps=0, dsa_events=[], error="Code too large to trace.")

    lang = req.language.lower()
    capped = min(req.max_steps, 2000)
    code_events = []

    if lang == "python":
        tracer = Tracer(
            source_lines=req.code.splitlines(),
            max_steps=capped,
        )
        steps, code_events, error = tracer.run(req.code)

    elif lang == "java":
        result = trace_java(req.code, max_steps=capped)
        if len(result) == 3:
            steps, code_events, error = result
        else:
            steps, error = result
            code_events = []

    else:
        return TraceResponse(steps=[], total_steps=0, dsa_events=[], code_events=[], error=None)

    detector = DSADetector()
    dsa_events = detector.detect(steps)

    # Phase 18: advanced DSA detection
    advanced = AdvancedDSADetector()
    advanced_events = advanced.detect(steps)

    # Merge DSA + code + advanced events into unified viz_events
    processor = EventProcessor()
    viz_events = processor.process(dsa_events, code_events, advanced_events)

    return TraceResponse(
        steps=[StepModel.from_trace_step(s) for s in steps],
        total_steps=len(steps),
        dsa_events=[DSAEventModel.from_dsa_event(e) for e in dsa_events],
        code_events=[CodeEventModel.from_code_event(e) for e in code_events],
        viz_events=[VizEventModel.from_viz_event(e) for e in viz_events],
        error=error,
    )
