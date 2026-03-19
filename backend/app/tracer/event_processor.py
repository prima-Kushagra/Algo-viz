"""
Execution Event Processor (Phase 17)

Merges DSA events + Code events into a unified VizEvent stream.
Also detects dp_update events from index_assign operations on
DP-like variable names.
"""
from __future__ import annotations
from dataclasses import dataclass, field
from typing import Any


_DP_NAMES = frozenset({"dp", "memo", "cache", "table", "f", "d"})


@dataclass
class VizEvent:
    step: int
    line: int
    type: str           # swap | push | pop | enqueue | dequeue | compare |
                        # assign | index_assign | pointer_move | dp_update
    structure: str      # variable name the event targets
    payload: dict = field(default_factory=dict)

    def to_dict(self) -> dict:
        return {
            "step": self.step,
            "line": self.line,
            "type": self.type,
            "structure": self.structure,
            "payload": self.payload,
        }


class EventProcessor:
    """
    Takes raw DSA events and Code events and produces a single
    unified VizEvent list, sorted by step then line.
    """

    def process(self, dsa_events: list, code_events: list,
                advanced_events: list[VizEvent] | None = None) -> list[VizEvent]:
        viz: list[VizEvent] = []

        # ── Convert DSA events ────────────────────────────────────
        for e in dsa_events:
            payload = {}
            if e.value is not None:
                payload["value"] = e.value
            if e.index1 is not None:
                payload["index1"] = e.index1
            if e.index2 is not None:
                payload["index2"] = e.index2
            viz.append(VizEvent(
                step=e.step,
                line=e.line,
                type=e.operation,
                structure=e.structure,
                payload=payload,
            ))

        # ── Convert Code events ───────────────────────────────────
        for e in code_events:
            payload = {
                "old_value": e.old_value,
                "new_value": e.new_value,
            }
            payload.update(e.details)

            evt_type = e.operation

            # ── dp_update detection ───────────────────────────────
            if e.operation == "index_assign":
                bare = e.details.get("array", e.target.split("[")[0])
                if bare.lower() in _DP_NAMES:
                    evt_type = "dp_update"
                    idx = e.details.get("index")
                    payload["index"] = idx
                    # 2D support: check if new_value looks like a list write
                    # at a specific sub-index (detected from target like dp[i][j])
                    self._enrich_dp_2d(e, payload)

            viz.append(VizEvent(
                step=e.step,
                line=e.line,
                type=evt_type,
                structure=e.details.get("array", e.target),
                payload=payload,
            ))

        # Append advanced detection events (already VizEvent instances)
        if advanced_events:
            viz.extend(advanced_events)

        # Sort by (step, line) for deterministic ordering
        viz.sort(key=lambda v: (v.step, v.line))
        return viz

    def _enrich_dp_2d(self, code_event, payload: dict):
        """
        If the target looks like dp[i] and the value change is a
        list-level single-index diff, add row/col to payload for 2D DP.
        """
        target = code_event.target
        # dp[2] → index=2; for 2D we'd see two consecutive index_assigns
        # or the outer list changed at one index (row), and within that
        # row one element changed (col).
        # For now, expose flat index; 2D detection works via the
        # frontend checking if the dp value is a list-of-lists.
        old_val = code_event.old_value
        new_val = code_event.new_value
        if isinstance(old_val, list) and isinstance(new_val, list):
            # The "index_assign" was on the outer list; find which inner
            # index changed to get col.
            if len(old_val) == len(new_val):
                for ci in range(len(old_val)):
                    if old_val[ci] != new_val[ci]:
                        payload["col"] = ci
                        break
            payload["row"] = code_event.details.get("index")
