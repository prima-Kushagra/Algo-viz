"""
AI Explanation Engine – placeholder implementation.

Currently generates rule-based explanations from trace data.
To integrate a real AI model in the future, replace _generate_explanations()
with your preferred API call and keep the request/response schema unchanged.
"""
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Any

router = APIRouter()


# ── request / response models ──────────────────────────────────────────── #

class ExplainRequest(BaseModel):
    code: str
    steps: list[dict[str, Any]]
    dsa_events: list[dict[str, Any]]


class StepExplanation(BaseModel):
    step: int
    text: str


class ExplainResponse(BaseModel):
    summary: str
    explanations: list[StepExplanation]
    error: str | None = None


# ── rule-based explanation helpers ────────────────────────────────────── #

def _fmt_val(v: Any, limit: int = 6) -> str:
    """Compact human-readable value."""
    if isinstance(v, dict) and '__type__' in v:
        t = v['__type__']
        if t == 'list':
            vals = v.get('values', [])
            inner = ', '.join(str(x) for x in vals[:limit])
            suffix = '...' if len(vals) > limit else ''
            return f"[{inner}{suffix}]"
        if t == 'object':
            return f"{v.get('__class__', 'obj')}(...)"
        if t == 'dict':
            return '{...}'
        return v.get('repr', str(v))[:40]
    if isinstance(v, list):
        inner = ', '.join(str(x) for x in v[:limit])
        suffix = '...' if len(v) > limit else ''
        return f"[{inner}{suffix}]"
    return repr(v)


def _explain_step(step: dict, dsa_events: dict) -> str:
    """Produce a one-sentence rule-based explanation for a single trace step."""
    event   = step.get('event', 'line')
    fn      = step.get('function', '<module>')
    line    = step.get('line', '?')
    variables = step.get('variables', {})
    step_num  = step.get('step')

    # DSA event at this step takes priority
    dsa = dsa_events.get(step_num)
    if dsa:
        op   = dsa['operation']
        struct = dsa['structure']
        val  = dsa.get('value')
        i1   = dsa.get('index1')
        i2   = dsa.get('index2')
        if op == 'push':
            return f"Line {line}: Pushed {repr(val)} onto stack `{struct}`."
        if op == 'pop':
            return f"Line {line}: Popped {repr(val)} from stack `{struct}`."
        if op == 'enqueue':
            return f"Line {line}: Enqueued {repr(val)} into queue `{struct}`."
        if op == 'dequeue':
            return f"Line {line}: Dequeued {repr(val)} from queue `{struct}`."
        if op == 'swap':
            return f"Line {line}: Swapped positions [{i1}] and [{i2}] in `{struct}`."
        if op == 'insert':
            return f"Line {line}: Inserted {repr(val)} at index [{i1}] in `{struct}`."
        if op == 'remove':
            return f"Line {line}: Removed element from `{struct}`."

    if event == 'call':
        args = ', '.join(f"{k}={_fmt_val(v)}" for k, v in list(variables.items())[:3])
        return f"Line {line}: Called function `{fn}` — arguments: {args}." if args else f"Line {line}: Called function `{fn}`."

    if event == 'return':
        rv = step.get('return_value')
        if rv is not None:
            return f"Line {line}: `{fn}` returned {_fmt_val(rv)}."
        return f"Line {line}: `{fn}` finished executing."

    if event == 'exception':
        return f"Line {line}: Exception raised — {step.get('exception', 'unknown error')}."

    # generic line event — describe variable state
    if variables:
        changed = ', '.join(f"{k} = {_fmt_val(v)}" for k, v in list(variables.items())[:3])
        return f"Line {line}: Variables — {changed}."

    return f"Line {line}: Executing in `{fn}`."


def _infer_summary(steps: list, dsa_events_list: list) -> str:
    """Generate a simple summary from the structure of the execution trace."""
    # Collect unique function names (excluding module-level)
    fns = list(dict.fromkeys(
        s['function'] for s in steps
        if s.get('function') and s['function'] != '<module>'
    ))

    ops = list(dict.fromkeys(e['operation'] for e in dsa_events_list))

    parts = []

    if fns:
        fn_list = ', '.join(f"`{f}`" for f in fns[:4])
        parts.append(f"This program defines and calls {fn_list}.")
    else:
        parts.append("This program runs at module level.")

    if ops:
        op_list = ', '.join(ops)
        parts.append(f"Data structure operations detected: {op_list}.")

    total = len(steps)
    parts.append(f"The execution trace contains {total} step{'s' if total != 1 else ''}.")

    # Placeholder notice
    parts.append("(AI summary placeholder — connect an LLM in explain.py to generate richer descriptions.)")

    return ' '.join(parts)


def _generate_explanations(
    steps: list,
    dsa_events_list: list,
) -> tuple[str, list[StepExplanation]]:
    """
    Rule-based explanation generator.

    TODO: Replace this function body with a real AI API call to get
    natural-language explanations. The return signature must stay the same:
        (summary: str, explanations: list[StepExplanation])
    """
    # Build a step→dsa_event lookup for O(1) access
    dsa_lookup: dict[int, dict] = {}
    for e in dsa_events_list:
        dsa_lookup.setdefault(e['step'], e)

    # Select which steps to explain (calls, returns, DSA events, sampled lines)
    dsa_steps = set(dsa_lookup.keys())
    selected: list[dict] = []
    for s in steps:
        ev = s.get('event', '')
        if ev in ('call', 'return', 'exception') or s.get('step') in dsa_steps:
            selected.append(s)

    # If too few interesting steps, sample line events
    if len(selected) < 8:
        line_steps = [s for s in steps if s.get('event') == 'line']
        stride = max(1, len(line_steps) // max(1, 8 - len(selected)))
        seen = {s['step'] for s in selected}
        for s in line_steps[::stride]:
            if s['step'] not in seen:
                selected.append(s)
                seen.add(s['step'])

    selected.sort(key=lambda s: s.get('step', 0))
    selected = selected[:40]

    summary = _infer_summary(steps, dsa_events_list)

    explanations = [
        StepExplanation(step=s['step'], text=_explain_step(s, dsa_lookup))
        for s in selected
    ]

    return summary, explanations


# ── endpoint ───────────────────────────────────────────────────────────── #

@router.post('/explain', response_model=ExplainResponse)
async def explain_code(req: ExplainRequest):
    try:
        summary, explanations = _generate_explanations(req.steps, req.dsa_events)
        return ExplainResponse(summary=summary, explanations=explanations)
    except Exception as exc:
        return ExplainResponse(summary='', explanations=[], error=str(exc))
