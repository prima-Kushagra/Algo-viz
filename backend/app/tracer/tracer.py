"""
Step-by-step execution tracer using sys.settrace.

Each step records:
  - step number
  - line number
  - event type: "line" | "call" | "return" | "exception"
  - local variable snapshot (JSON-safe)
  - function name (if inside a call)
  - return value (on "return" events)
  - exception message (on "exception" events)
"""
import sys
import copy
from dataclasses import dataclass, field
from typing import Any


# Types that are safe to include in the JSON snapshot as-is
_PRIMITIVES = (int, float, bool, str, type(None))

# Maximum number of items shown for lists/dicts/sets
_MAX_ITEMS = 20
# Maximum string length
_MAX_STR = 200


def _safe_repr(value: Any, depth: int = 0) -> Any:
    """Recursively convert a value to a JSON-serialisable form."""
    if depth > 3:
        return "..."

    if isinstance(value, _PRIMITIVES):
        if isinstance(value, str) and len(value) > _MAX_STR:
            return value[:_MAX_STR] + "…"
        return value

    if isinstance(value, (list, tuple)):
        tag = "list" if isinstance(value, list) else "tuple"
        items = [_safe_repr(v, depth + 1) for v in value[:_MAX_ITEMS]]
        result = {"__type__": tag, "values": items}
        if len(value) > _MAX_ITEMS:
            result["truncated"] = len(value) - _MAX_ITEMS
        return result

    if isinstance(value, dict):
        items = {
            str(k): _safe_repr(v, depth + 1)
            for k, v in list(value.items())[:_MAX_ITEMS]
        }
        result = {"__type__": "dict", "values": items}
        if len(value) > _MAX_ITEMS:
            result["truncated"] = len(value) - _MAX_ITEMS
        return result

    if isinstance(value, set):
        items = [_safe_repr(v, depth + 1) for v in list(value)[:_MAX_ITEMS]]
        result = {"__type__": "set", "values": items}
        if len(value) > _MAX_ITEMS:
            result["truncated"] = len(value) - _MAX_ITEMS
        return result

    # Class instance – serialise via __dict__ (covers Node, BST, Graph objects)
    if hasattr(value, "__dict__") and not isinstance(value, type):
        cls_name = type(value).__name__
        attrs = {
            k: _safe_repr(v, depth + 1)
            for k, v in list(vars(value).items())[:_MAX_ITEMS]
            if not k.startswith("__")
        }
        return {"__type__": "object", "__class__": cls_name, **attrs}

    # Fallback: use repr, capped
    r = repr(value)
    return r[:_MAX_STR] + "…" if len(r) > _MAX_STR else r


def _snapshot(local_vars: dict) -> dict:
    """Return a JSON-safe snapshot of local variables, skipping internals."""
    return {
        k: _safe_repr(v)
        for k, v in local_vars.items()
        if not k.startswith("__")
    }


@dataclass
class TraceStep:
    step: int
    line: int
    event: str                       # line | call | return | exception
    function: str = "<module>"
    variables: dict = field(default_factory=dict)
    return_value: Any = None
    exception: str | None = None
    changed_variables: dict = field(default_factory=dict)


class Tracer:
    def __init__(self, source_lines: list[str], max_steps: int = 1000):
        self.source_lines = source_lines
        self.max_steps = max_steps
        self.steps: list[TraceStep] = []
        self._step = 0
        self._call_stack: list[str] = []
        self._prev_snapshot: dict = {}

    # ------------------------------------------------------------------ #
    #  sys.settrace callback                                               #
    # ------------------------------------------------------------------ #

    def _diff_snap(self, curr: dict) -> dict:
        """Compute which variables changed since the previous snapshot."""
        from .code_events import diff_snapshots
        changed = diff_snapshots(self._prev_snapshot, curr)
        self._prev_snapshot = curr
        return changed

    def _trace(self, frame, event: str, arg):
        # Only trace the user's own code (filename == <string>)
        if frame.f_code.co_filename != "<string>":
            return self._trace

        if self._step >= self.max_steps:
            return None  # stop tracing

        fn_name = frame.f_code.co_name
        lineno = frame.f_lineno
        local_snap = _snapshot(frame.f_locals)
        changed = self._diff_snap(local_snap)

        if event == "call":
            self._call_stack.append(fn_name)
            self.steps.append(TraceStep(
                step=self._step,
                line=lineno,
                event="call",
                function=fn_name,
                variables=local_snap,
                changed_variables=changed,
            ))

        elif event == "line":
            fn = self._call_stack[-1] if self._call_stack else "<module>"
            self.steps.append(TraceStep(
                step=self._step,
                line=lineno,
                event="line",
                function=fn,
                variables=local_snap,
                changed_variables=changed,
            ))

        elif event == "return":
            fn = self._call_stack.pop() if self._call_stack else "<module>"
            self.steps.append(TraceStep(
                step=self._step,
                line=lineno,
                event="return",
                function=fn,
                variables=local_snap,
                return_value=_safe_repr(arg),
                changed_variables=changed,
            ))

        elif event == "exception":
            exc_type, exc_value, _ = arg
            fn = self._call_stack[-1] if self._call_stack else "<module>"
            self.steps.append(TraceStep(
                step=self._step,
                line=lineno,
                event="exception",
                function=fn,
                variables=local_snap,
                exception=f"{exc_type.__name__}: {exc_value}",
                changed_variables=changed,
            ))

        self._step += 1
        return self._trace

    # ------------------------------------------------------------------ #
    #  Public API                                                          #
    # ------------------------------------------------------------------ #

    def run(self, code: str) -> tuple[list[TraceStep], list, str | None]:
        """
        Execute *code* under the tracer.
        Returns (steps, code_events, error_message | None).
        """
        import io
        from contextlib import redirect_stdout, redirect_stderr
        from .code_events import extract_comparisons, ChangeDetector

        stdout_buf = io.StringIO()
        stderr_buf = io.StringIO()
        error: str | None = None

        try:
            compiled = compile(code, "<string>", "exec")
        except SyntaxError as exc:
            return [], [], f"SyntaxError: {exc}"

        # Pre-analyse source for comparison expressions
        comparisons = extract_comparisons(code)

        sys.settrace(self._trace)
        try:
            with redirect_stdout(stdout_buf), redirect_stderr(stderr_buf):
                exec(compiled, {})  # noqa: S102
        except Exception as exc:
            error = f"{type(exc).__name__}: {exc}"
        finally:
            sys.settrace(None)

        # Post-process: detect code events from changed_variables + AST
        detector = ChangeDetector(comparisons)
        code_events = detector.detect(self.steps)

        return self.steps, code_events, error
