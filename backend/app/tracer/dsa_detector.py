"""
DSA Operation Detector.

Analyses consecutive variable snapshots produced by the tracer and
emits structured events for data-structure operations:

  push / pop          – list used as a stack  (append / pop from end)
  enqueue / dequeue   – list/deque            (append end / remove front)
  swap                – array in-place swap   (same length, 2 positions differ)
  insert              – list insert anywhere  (length +1, not at end/front)
  remove              – list remove anywhere  (length -1, not at end/front)

Each event is tied to the trace step where the change was first visible.
"""
from __future__ import annotations
from dataclasses import dataclass, field
from typing import Any
import json


# ---------------------------------------------------------------------------
# Data model
# ---------------------------------------------------------------------------

@dataclass
class DSAEvent:
    step: int
    line: int
    operation: str          # push | pop | enqueue | dequeue | swap | insert | remove
    structure: str          # variable name
    value: Any = None       # element involved
    index1: int | None = None   # swap index
    index2: int | None = None   # swap index

    def to_dict(self) -> dict:
        return {
            "step": self.step,
            "line": self.line,
            "operation": self.operation,
            "structure": self.structure,
            "value": self.value,
            "index1": self.index1,
            "index2": self.index2,
        }


# ---------------------------------------------------------------------------
# Helpers to unpack the serialised snapshot format produced by tracer.py
# ---------------------------------------------------------------------------

def _extract_list(val: Any) -> list | None:
    """
    Return a flat list of JSON-comparable items from a tracer snapshot value.
    Returns None if the value is not list-like.
    """
    if isinstance(val, list):
        return val

    if isinstance(val, dict):
        t = val.get("__type__")
        if t in ("list", "tuple"):
            return val.get("values", [])

    return None


def _items_equal(a: Any, b: Any) -> bool:
    """Deep equality via JSON serialisation (handles nested dicts/lists)."""
    try:
        return json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True)
    except (TypeError, ValueError):
        return str(a) == str(b)


# ---------------------------------------------------------------------------
# Detector
# ---------------------------------------------------------------------------

class DSADetector:
    """
    Walk trace steps and emit DSA events by comparing consecutive snapshots
    of list-valued variables.

    Multi-step swap detection: Java-style swaps use three statements
    (tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp) which produce two
    consecutive single-position changes. We track a "half-swap" state
    so the pair is merged into one swap event.
    """

    def __init__(self):
        self._prev: dict[str, list] = {}  # var_name → extracted list
        # Track pending half-swaps: var_name → (step, line, original_list, changed_index)
        self._half_swap: dict[str, tuple] = {}

    def detect(self, steps: list) -> list[DSAEvent]:
        events: list[DSAEvent] = []

        for step in steps:
            for var_name, curr_val in step.variables.items():
                curr_list = _extract_list(curr_val)
                if curr_list is None:
                    continue

                prev_list = self._prev.get(var_name)

                if prev_list is not None:
                    new_events = self._compare(
                        step.step, step.line, var_name, prev_list, curr_list
                    )
                    events.extend(new_events)

                self._prev[var_name] = curr_list

        return events

    # ------------------------------------------------------------------ #
    #  Core comparison logic                                               #
    # ------------------------------------------------------------------ #

    def _compare(
        self,
        step: int,
        line: int,
        var: str,
        prev: list,
        curr: list,
    ) -> list[DSAEvent]:
        pl, cl = len(prev), len(curr)

        # ── length increased by 1 ──────────────────────────────────────
        if cl == pl + 1:
            return self._detect_insert(step, line, var, prev, curr)

        # ── length decreased by 1 ──────────────────────────────────────
        if cl == pl - 1:
            return self._detect_remove(step, line, var, prev, curr)

        # ── same length: check for swap ───────────────────────────────
        if cl == pl and cl >= 2:
            return self._detect_swap(step, line, var, prev, curr)

        return []

    def _detect_insert(self, step, line, var, prev, curr) -> list[DSAEvent]:
        pl = len(prev)

        # appended at end → push (stack semantics)
        if _items_equal(curr[:pl], prev):
            return [DSAEvent(step=step, line=line, operation="push",
                             structure=var, value=curr[-1])]

        # prepended at front → enqueue (queue semantics, front-insert)
        if _items_equal(curr[1:], prev):
            return [DSAEvent(step=step, line=line, operation="enqueue",
                             structure=var, value=curr[0])]

        # inserted somewhere in the middle
        return [DSAEvent(step=step, line=line, operation="insert",
                         structure=var, value=None)]

    def _detect_remove(self, step, line, var, prev, curr) -> list[DSAEvent]:
        cl = len(curr)

        # removed from end → pop (stack)
        if _items_equal(curr, prev[:cl]):
            return [DSAEvent(step=step, line=line, operation="pop",
                             structure=var, value=prev[-1])]

        # removed from front → dequeue
        if _items_equal(curr, prev[1:]):
            return [DSAEvent(step=step, line=line, operation="dequeue",
                             structure=var, value=prev[0])]

        # removed from middle
        return [DSAEvent(step=step, line=line, operation="remove",
                         structure=var, value=None)]

    def _detect_swap(self, step, line, var, prev, curr) -> list[DSAEvent]:
        diffs = [
            i for i in range(len(prev))
            if not _items_equal(prev[i], curr[i])
        ]

        # Classic atomic swap: exactly 2 positions differ and values cross
        if len(diffs) == 2:
            i1, i2 = diffs
            if _items_equal(prev[i1], curr[i2]) and _items_equal(prev[i2], curr[i1]):
                # Clear any pending half-swap for this var
                self._half_swap.pop(var, None)
                return [DSAEvent(step=step, line=line, operation="swap",
                                 structure=var,
                                 value=[curr[i1], curr[i2]],
                                 index1=i1, index2=i2)]

        # Multi-step swap detection (Java: tmp=a[i]; a[i]=a[j]; a[j]=tmp)
        if len(diffs) == 1:
            changed_idx = diffs[0]
            pending = self._half_swap.get(var)

            if pending is not None:
                orig_list, first_idx = pending[2], pending[3]
                # Check if orig[first_idx] and orig[changed_idx] are now swapped
                if (len(orig_list) == len(curr)
                    and _items_equal(orig_list[first_idx], curr[changed_idx])
                    and _items_equal(orig_list[changed_idx], curr[first_idx])):
                    self._half_swap.pop(var, None)
                    return [DSAEvent(step=step, line=line, operation="swap",
                                     structure=var,
                                     value=[curr[first_idx], curr[changed_idx]],
                                     index1=first_idx, index2=changed_idx)]

            # Store as pending half-swap (original state = prev before this change)
            self._half_swap[var] = (step, line, prev, changed_idx)
            return []

        # More than 2 diffs or 0 diffs → not a swap, clear pending
        self._half_swap.pop(var, None)
        return []
