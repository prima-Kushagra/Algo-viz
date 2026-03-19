"""
AI Explanation Engine – rule-based implementation with viz event support.

Generates contextual step-by-step explanations from trace data,
DSA events, and visualization events (swap, DP update, BFS visit, etc.).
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
    viz_events: list[dict[str, Any]] = []
    code_events: list[dict[str, Any]] = []


class StepExplanation(BaseModel):
    step: int
    text: str


class ExplainResponse(BaseModel):
    summary: str
    explanations: list[StepExplanation]
    error: str | None = None


# ── value formatting ───────────────────────────────────────────────────── #

def _fmt_val(v: Any, limit: int = 6) -> str:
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


# ── viz event explanation ──────────────────────────────────────────────── #

def _explain_viz_event(evt: dict) -> str | None:
    """Generate a contextual explanation from a viz event."""
    t = evt.get('type', '')
    payload = evt.get('payload', {})
    struct = evt.get('structure', '?')

    if t == 'swap':
        i1 = payload.get('index1', '?')
        i2 = payload.get('index2', '?')
        return f"Swapped `{struct}[{i1}]` and `{struct}[{i2}]`."

    if t == 'dp_update':
        idx = payload.get('index')
        row = payload.get('row')
        col = payload.get('col')
        val = payload.get('new_value', '?')
        if row is not None and col is not None:
            return f"DP update: `{struct}[{row}][{col}]` = {val}."
        if idx is not None:
            return f"DP update: `{struct}[{idx}]` = {val}."
        return f"DP update on `{struct}`."

    if t == 'bfs_visit':
        node = payload.get('node', '?')
        order = payload.get('order', '?')
        return f"BFS visited node `{node}` (order #{order})."

    if t == 'dfs_visit':
        node = payload.get('node', '?')
        order = payload.get('order', '?')
        return f"DFS visited node `{node}` (order #{order})."

    if t == 'window_move':
        left = payload.get('left', '?')
        right = payload.get('right', '?')
        ln = payload.get('left_name', 'left')
        rn = payload.get('right_name', 'right')
        return f"Window slid: `{ln}`={left}, `{rn}`={right} on `{struct}`."

    if t == 'two_pointer':
        ptrs = payload.get('pointers', [])
        pattern = payload.get('pattern', 'unknown')
        names = ', '.join(f"`{p['name']}`={p['index']}" for p in ptrs)
        return f"Two pointers ({pattern}): {names}."

    if t == 'tree_visit':
        val = payload.get('node_value', '?')
        ptr = payload.get('pointer', '?')
        return f"Tree traversal: visiting node `{val}` via `{ptr}`."

    if t == 'll_traverse':
        fr = payload.get('from_value', '?')
        to = payload.get('to_value', '?')
        ptr = payload.get('pointer', struct)
        return f"Linked list: `{ptr}` moved from node {fr} to node {to}."

    if t == 'll_insert':
        val = payload.get('node_value', '?')
        return f"Linked list: inserted node `{val}` into `{struct}`."

    if t == 'll_delete':
        val = payload.get('node_value', '?')
        return f"Linked list: deleted node `{val}` from `{struct}`."

    if t == 'compare':
        op = payload.get('op', '?')
        left_expr = payload.get('left', '?')
        right_expr = payload.get('right', '?')
        lv = payload.get('left_val')
        rv = payload.get('right_val')
        if lv is not None and rv is not None:
            return f"Compared: {left_expr}={lv} {op} {right_expr}={rv}."
        return f"Compared: {left_expr} {op} {right_expr}."

    if t == 'pointer_move':
        old = payload.get('old_value', '?')
        new = payload.get('new_value', '?')
        direction = payload.get('direction', '')
        return f"Pointer `{struct}` moved {direction}: {old} -> {new}."

    if t == 'index_assign':
        old = payload.get('old_value', '?')
        new = payload.get('new_value', '?')
        return f"Assigned `{struct}` = {new} (was {old})."

    if t == 'binary_search':
        mid = payload.get('mid', '?')
        left = payload.get('left', '?')
        right = payload.get('right', '?')
        return f"Binary search: mid={mid}, range=[{left}..{right}]."

    if t == 'backtrack_push':
        vals = payload.get('values', [])
        return f"Backtracking: added to `{struct}` -> {vals}."

    if t == 'backtrack_pop':
        vals = payload.get('values', [])
        return f"Backtracking: removed from `{struct}` -> {vals}."

    if t == 'prefix_sum':
        length = payload.get('length', '?')
        last = payload.get('last_value', '?')
        return f"Prefix sum `{struct}` grew to length {length}, last={last}."

    if t == 'hashmap_update':
        size = payload.get('size', '?')
        return f"Hash map `{struct}` updated, {size} entries."

    return None


# ── step explanation ───────────────────────────────────────────────────── #

def _explain_step(step: dict, dsa_lookup: dict, viz_lookup: dict) -> str:
    """Produce a one-sentence explanation for a trace step."""
    event = step.get('event', 'line')
    fn = step.get('function', '<module>')
    line = step.get('line', '?')
    variables = step.get('variables', {})
    step_num = step.get('step')

    # Viz event explanation takes highest priority (most contextual)
    viz_evts = viz_lookup.get(step_num, [])
    for ve in viz_evts:
        explanation = _explain_viz_event(ve)
        if explanation:
            return f"L{line}: {explanation}"

    # DSA event fallback
    dsa = dsa_lookup.get(step_num)
    if dsa:
        op = dsa['operation']
        struct = dsa['structure']
        val = dsa.get('value')
        i1 = dsa.get('index1')
        i2 = dsa.get('index2')
        if op == 'push':
            return f"L{line}: Pushed {repr(val)} onto `{struct}`."
        if op == 'pop':
            return f"L{line}: Popped {repr(val)} from `{struct}`."
        if op == 'enqueue':
            return f"L{line}: Enqueued {repr(val)} into `{struct}`."
        if op == 'dequeue':
            return f"L{line}: Dequeued {repr(val)} from `{struct}`."
        if op == 'swap':
            return f"L{line}: Swapped [{i1}] and [{i2}] in `{struct}`."
        if op == 'insert':
            return f"L{line}: Inserted {repr(val)} at [{i1}] in `{struct}`."
        if op == 'remove':
            return f"L{line}: Removed element from `{struct}`."

    if event == 'call':
        args = ', '.join(f"{k}={_fmt_val(v)}" for k, v in list(variables.items())[:3])
        return f"L{line}: Called `{fn}`({args})." if args else f"L{line}: Called `{fn}`."

    if event == 'return':
        rv = step.get('return_value')
        if rv is not None:
            return f"L{line}: `{fn}` returned {_fmt_val(rv)}."
        return f"L{line}: `{fn}` finished."

    if event == 'exception':
        return f"L{line}: Exception — {step.get('exception', 'unknown')}."

    # Generic line: show changed variables if available
    changed = step.get('changed_variables', {})
    if changed:
        parts = ', '.join(f"{k}={_fmt_val(v.get('new', v))}" for k, v in list(changed.items())[:3])
        return f"L{line}: {parts}."

    if variables:
        parts = ', '.join(f"{k}={_fmt_val(v)}" for k, v in list(variables.items())[:3])
        return f"L{line}: {parts}."

    return f"L{line}: Executing in `{fn}`."


# ── summary ────────────────────────────────────────────────────────────── #

def _infer_summary(steps: list, dsa_events_list: list, viz_events_list: list) -> str:
    fns = list(dict.fromkeys(
        s['function'] for s in steps
        if s.get('function') and s['function'] != '<module>'
    ))
    ops = list(dict.fromkeys(e['operation'] for e in dsa_events_list))

    # Detect patterns from viz events
    viz_types = set(e.get('type', '') for e in viz_events_list)
    patterns = []
    if 'bfs_visit' in viz_types: patterns.append('BFS traversal')
    if 'dfs_visit' in viz_types: patterns.append('DFS traversal')
    if 'dp_update' in viz_types: patterns.append('dynamic programming')
    if 'window_move' in viz_types: patterns.append('sliding window')
    if 'two_pointer' in viz_types: patterns.append('two-pointer')
    if 'tree_visit' in viz_types: patterns.append('tree traversal')
    if 'll_traverse' in viz_types: patterns.append('linked list traversal')
    if 'binary_search' in viz_types: patterns.append('binary search')
    if 'backtrack_push' in viz_types or 'backtrack_pop' in viz_types: patterns.append('backtracking')
    if 'prefix_sum' in viz_types: patterns.append('prefix sum')
    if 'hashmap_update' in viz_types: patterns.append('hash map counting')

    parts = []
    if fns:
        fn_list = ', '.join(f"`{f}`" for f in fns[:4])
        parts.append(f"Functions: {fn_list}.")
    if ops:
        parts.append(f"Operations: {', '.join(ops)}.")
    if patterns:
        parts.append(f"Patterns detected: {', '.join(patterns)}.")

    parts.append(f"{len(steps)} execution steps traced.")
    return ' '.join(parts)


# ── main generator ─────────────────────────────────────────────────────── #

def _generate_explanations(
    steps: list,
    dsa_events_list: list,
    viz_events_list: list,
) -> tuple[str, list[StepExplanation]]:
    # Build lookups
    dsa_lookup: dict[int, dict] = {}
    for e in dsa_events_list:
        dsa_lookup.setdefault(e['step'], e)

    viz_lookup: dict[int, list] = {}
    for e in viz_events_list:
        viz_lookup.setdefault(e['step'], []).append(e)

    # Select steps: all that have viz/dsa events, plus calls/returns/exceptions
    interesting_steps = set(dsa_lookup.keys()) | set(viz_lookup.keys())
    selected: list[dict] = []
    for s in steps:
        ev = s.get('event', '')
        if (s.get('step') in interesting_steps
                or ev in ('call', 'return', 'exception')):
            selected.append(s)

    # Fill in sampled line steps if too few
    if len(selected) < 12:
        line_steps = [s for s in steps if s.get('event') == 'line']
        stride = max(1, len(line_steps) // max(1, 12 - len(selected)))
        seen = {s['step'] for s in selected}
        for s in line_steps[::stride]:
            if s['step'] not in seen:
                selected.append(s)
                seen.add(s['step'])

    selected.sort(key=lambda s: s.get('step', 0))
    selected = selected[:200]

    summary = _infer_summary(steps, dsa_events_list, viz_events_list)
    explanations = [
        StepExplanation(step=s['step'], text=_explain_step(s, dsa_lookup, viz_lookup))
        for s in selected
    ]

    return summary, explanations


# ── endpoint ───────────────────────────────────────────────────────────── #

@router.post('/explain', response_model=ExplainResponse)
async def explain_code(req: ExplainRequest):
    try:
        summary, explanations = _generate_explanations(
            req.steps, req.dsa_events, req.viz_events
        )
        return ExplainResponse(summary=summary, explanations=explanations)
    except Exception as exc:
        return ExplainResponse(summary='', explanations=[], error=str(exc))
