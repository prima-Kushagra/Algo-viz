"""
Fine-grained code-level events detected from tracer snapshots.

These complement (not replace) the DSA events from dsa_detector.py.
They capture individual operations: assignments, index writes,
comparisons, and pointer/counter movements.
"""
from __future__ import annotations
from dataclasses import dataclass, field
from typing import Any
import ast
import json


# ---------------------------------------------------------------------------
# Data model
# ---------------------------------------------------------------------------

@dataclass
class CodeEvent:
    step: int
    line: int
    operation: str      # assign | index_assign | compare | pointer_move
    target: str         # variable name (or "arr[i]" for index_assign)
    old_value: Any = None
    new_value: Any = None
    details: dict = field(default_factory=dict)

    def to_dict(self) -> dict:
        return {
            "step": self.step,
            "line": self.line,
            "operation": self.operation,
            "target": self.target,
            "old_value": self.old_value,
            "new_value": self.new_value,
            "details": self.details,
        }


# ---------------------------------------------------------------------------
# Pointer-like variable names (common loop counters / two-pointer names)
# ---------------------------------------------------------------------------

_POINTER_NAMES = frozenset({
    "i", "j", "k", "l", "m", "n",
    "left", "right", "lo", "hi", "low", "high",
    "start", "end", "begin",
    "slow", "fast", "p", "q",
    "head", "tail", "current", "curr", "prev", "node", "ptr",
    "top", "bottom", "front", "rear",
    "idx", "index", "pos",
})


# ---------------------------------------------------------------------------
# AST comparison extractor
# ---------------------------------------------------------------------------

_CMP_OP_MAP = {
    ast.Gt: ">", ast.Lt: "<",
    ast.GtE: ">=", ast.LtE: "<=",
    ast.Eq: "==", ast.NotEq: "!=",
    ast.Is: "is", ast.IsNot: "is not",
    ast.In: "in", ast.NotIn: "not in",
}


def _ast_node_to_str(node: ast.AST) -> str:
    """Best-effort conversion of an AST node to its source representation."""
    try:
        return ast.unparse(node)
    except Exception:
        return "?"


def extract_comparisons(source: str) -> dict[int, list[dict]]:
    """
    Parse Python source and return a map of line_number → comparison info.
    Each entry: {"op": ">", "left": "arr[j]", "right": "arr[j+1]"}
    """
    result: dict[int, list[dict]] = {}
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return result

    for node in ast.walk(tree):
        if isinstance(node, ast.Compare):
            left = node.comparators[0] if node.comparators else None
            for op, comparator in zip(node.ops, node.comparators):
                op_str = _CMP_OP_MAP.get(type(op), "?")
                info = {
                    "op": op_str,
                    "left": _ast_node_to_str(node.left),
                    "right": _ast_node_to_str(comparator),
                }
                line = getattr(node, "lineno", 0)
                result.setdefault(line, []).append(info)

    return result


# ---------------------------------------------------------------------------
# Snapshot differ
# ---------------------------------------------------------------------------

def _items_equal_json(a: Any, b: Any) -> bool:
    """Deep equality via JSON serialisation."""
    if a is b:
        return True
    try:
        return json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True)
    except (TypeError, ValueError):
        return str(a) == str(b)


def _extract_list_values(val: Any) -> list | None:
    """Extract a flat list from a tracer snapshot value."""
    if isinstance(val, list):
        return val
    if isinstance(val, dict):
        t = val.get("__type__")
        if t in ("list", "tuple"):
            return val.get("values", [])
    return None


def diff_snapshots(prev: dict, curr: dict) -> dict:
    """
    Compare two variable snapshots.
    Returns: {var_name: {"old": ..., "new": ...}} for variables that changed.
    """
    changed = {}
    all_keys = set(list(prev.keys()) + list(curr.keys()))
    for key in all_keys:
        if key.startswith("__"):
            continue
        old_val = prev.get(key)
        new_val = curr.get(key)
        if not _items_equal_json(old_val, new_val):
            changed[key] = {"old": old_val, "new": new_val}
    return changed


# ---------------------------------------------------------------------------
# Code event detector (post-processing pass)
# ---------------------------------------------------------------------------

class ChangeDetector:
    """
    Walk trace steps and emit CodeEvents by analysing changed_variables
    and AST comparison info.
    """

    def __init__(self, comparisons: dict[int, list[dict]] | None = None):
        self.comparisons = comparisons or {}

    def detect(self, steps: list) -> list[CodeEvent]:
        events: list[CodeEvent] = []

        for step in steps:
            changed = getattr(step, "changed_variables", None) or {}
            line = step.line

            # ── Emit compare events if this line has comparisons ────────
            if line in self.comparisons and step.event == "line":
                for cmp_info in self.comparisons[line]:
                    # Try to resolve operand values from variables
                    resolved = self._resolve_compare(
                        cmp_info, step.variables
                    )
                    events.append(CodeEvent(
                        step=step.step,
                        line=line,
                        operation="compare",
                        target=cmp_info.get("left", "?"),
                        old_value=resolved.get("left_val"),
                        new_value=resolved.get("right_val"),
                        details={
                            "op": cmp_info["op"],
                            "left": cmp_info["left"],
                            "right": cmp_info["right"],
                            "left_val": resolved.get("left_val"),
                            "right_val": resolved.get("right_val"),
                        },
                    ))

            # ── Emit events for each changed variable ───────────────────
            for var_name, change in changed.items():
                old_val = change.get("old")
                new_val = change.get("new")
                ev = self._classify_change(
                    step.step, line, var_name, old_val, new_val
                )
                if ev:
                    events.append(ev)

        return events

    def _classify_change(
        self, step: int, line: int, var: str, old_val: Any, new_val: Any
    ) -> CodeEvent | None:
        """Classify a single variable change into a CodeEvent."""

        # New variable (first assignment)
        if old_val is None and new_val is not None:
            return CodeEvent(
                step=step, line=line, operation="assign",
                target=var, old_value=old_val, new_value=new_val,
                details={"first_assign": True},
            )

        # Check for index_assign: list same length, exactly 1 index differs
        old_list = _extract_list_values(old_val)
        new_list = _extract_list_values(new_val)
        if (old_list is not None and new_list is not None
                and len(old_list) == len(new_list) and len(old_list) > 0):
            diffs = [
                i for i in range(len(old_list))
                if not _items_equal_json(old_list[i], new_list[i])
            ]
            if len(diffs) == 1:
                idx = diffs[0]
                return CodeEvent(
                    step=step, line=line, operation="index_assign",
                    target=f"{var}[{idx}]",
                    old_value=old_list[idx], new_value=new_list[idx],
                    details={"index": idx, "array": var},
                )

        # Pointer move: integer changed by ±1 with pointer-like name
        if (var.lower() in _POINTER_NAMES
                and isinstance(old_val, (int, float))
                and isinstance(new_val, (int, float))):
            delta = new_val - old_val
            if delta == 1:
                return CodeEvent(
                    step=step, line=line, operation="pointer_move",
                    target=var, old_value=old_val, new_value=new_val,
                    details={"direction": "increment"},
                )
            elif delta == -1:
                return CodeEvent(
                    step=step, line=line, operation="pointer_move",
                    target=var, old_value=old_val, new_value=new_val,
                    details={"direction": "decrement"},
                )

        # Object traversal (current = current.next style)
        if (var.lower() in _POINTER_NAMES
                and isinstance(old_val, dict)
                and isinstance(new_val, dict)
                and old_val.get("__type__") == "object"
                and new_val.get("__type__") == "object"):
            return CodeEvent(
                step=step, line=line, operation="pointer_move",
                target=var, old_value=None, new_value=None,
                details={"direction": "traverse"},
            )

        # General assignment
        return CodeEvent(
            step=step, line=line, operation="assign",
            target=var, old_value=old_val, new_value=new_val,
            details={},
        )

    def _resolve_compare(self, cmp_info: dict, variables: dict) -> dict:
        """Try to resolve comparison operand values from the variable snapshot."""
        result = {}

        for side in ("left", "right"):
            expr = cmp_info.get(side, "")
            val_key = f"{side}_val"

            # Simple variable name
            if expr in variables:
                result[val_key] = variables[expr]
                continue

            # Array subscript: arr[i] → resolve arr and i
            if "[" in expr and expr.endswith("]"):
                arr_name = expr[:expr.index("[")]
                idx_expr = expr[expr.index("[") + 1:-1]
                arr_val = variables.get(arr_name)
                arr_list = _extract_list_values(arr_val)

                # Try to evaluate the index expression
                if arr_list is not None:
                    try:
                        idx = _eval_index(idx_expr, variables)
                        if idx is not None and 0 <= idx < len(arr_list):
                            result[val_key] = arr_list[idx]
                            continue
                    except Exception:
                        pass

            result[val_key] = None

        return result


def _eval_index(expr: str, variables: dict) -> int | None:
    """Safely evaluate a simple index expression like 'j', 'j+1', 'i-1'."""
    # Direct variable
    if expr in variables and isinstance(variables[expr], int):
        return variables[expr]

    # Simple arithmetic: var+N or var-N
    for op_char in ("+", "-"):
        if op_char in expr:
            parts = expr.split(op_char, 1)
            if len(parts) == 2:
                var_part = parts[0].strip()
                num_part = parts[1].strip()
                if var_part in variables and isinstance(variables[var_part], int):
                    try:
                        num = int(num_part)
                        if op_char == "+":
                            return variables[var_part] + num
                        else:
                            return variables[var_part] - num
                    except ValueError:
                        pass

    # Try direct int
    try:
        return int(expr)
    except ValueError:
        return None
