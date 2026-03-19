"""
Advanced DSA Detection (Phase 18)

Detects linked list operations, tree traversals, BFS/DFS patterns,
sliding windows, and two-pointer movements from tracer snapshots.
"""
from __future__ import annotations
from typing import Any
from app.tracer.event_processor import VizEvent


# ── helpers ───────────────────────────────────────────────────────────────

def _is_ll_node(val: Any) -> bool:
    """Check if value looks like a linked list node (object with 'next')."""
    return (isinstance(val, dict)
            and val.get("__type__") == "object"
            and "next" in val)


def _is_tree_node(val: Any) -> bool:
    """Check if value looks like a tree node (object with left/right)."""
    return (isinstance(val, dict)
            and val.get("__type__") == "object"
            and ("left" in val or "right" in val))


def _node_value(obj: dict) -> Any:
    """Extract the value of a node object."""
    for key in ("val", "value", "data", "key"):
        if key in obj:
            return obj[key]
    return None


def _chain_values(obj: Any, max_depth: int = 50) -> list:
    """Walk 'next' pointers and collect node values."""
    vals = []
    cur = obj
    seen = 0
    while isinstance(cur, dict) and cur.get("__type__") == "object" and seen < max_depth:
        v = _node_value(cur)
        if v is not None:
            vals.append(v)
        cur = cur.get("next")
        seen += 1
    return vals


def _is_graph_var(val: Any) -> bool:
    """Check if variable is a graph adjacency list (dict of lists)."""
    if not isinstance(val, dict):
        return False
    if val.get("__type__") == "dict":
        inner = val.get("values", {})
        if not isinstance(inner, dict) or len(inner) == 0:
            return False
        return all(
            isinstance(v, list) or (isinstance(v, dict) and v.get("__type__") in ("list", "set"))
            for v in inner.values()
        )
    return False


def _extract_set_values(val: Any) -> set | None:
    """Extract values from a set-typed variable."""
    if isinstance(val, dict) and val.get("__type__") == "set":
        return set(val.get("values", []))
    if isinstance(val, set):
        return val
    return None


def _extract_list_values(val: Any) -> list | None:
    """Extract values from a list-typed variable."""
    if isinstance(val, list):
        return val
    if isinstance(val, dict) and val.get("__type__") in ("list", "tuple"):
        return val.get("values", [])
    return None


# ── pointer name sets ─────────────────────────────────────────────────────

_LL_POINTER_NAMES = frozenset({
    "current", "curr", "node", "ptr", "prev", "head", "tail",
    "p", "q", "slow", "fast", "runner",
})

_WINDOW_PAIRS = [
    ("left", "right"), ("start", "end"), ("lo", "hi"),
    ("low", "high"), ("l", "r"),
]

_CONVERGE_PAIRS = [
    ("left", "right"), ("lo", "hi"), ("low", "high"),
    ("i", "j"), ("l", "r"),
]

_QUEUE_NAMES = frozenset({"queue", "q", "bfs_queue", "deque", "frontier"})
_STACK_NAMES = frozenset({"stack", "s", "dfs_stack"})
_VISITED_NAMES = frozenset({"visited", "seen", "visit"})


class AdvancedDSADetector:
    """Post-processing detector for advanced DSA patterns."""

    def detect(self, steps: list) -> list[VizEvent]:
        events: list[VizEvent] = []
        events.extend(self._detect_linked_list_ops(steps))
        events.extend(self._detect_tree_visits(steps))
        events.extend(self._detect_traversal_pattern(steps))
        events.extend(self._detect_sliding_window(steps))
        events.extend(self._detect_two_pointer(steps))
        events.extend(self._detect_binary_search(steps))
        events.extend(self._detect_backtracking(steps))
        events.extend(self._detect_prefix_sum(steps))
        events.extend(self._detect_hashmap_pattern(steps))
        events.sort(key=lambda e: (e.step, e.line))
        return events

    # ── 1. Linked list detection ──────────────────────────────────────

    def _detect_linked_list_ops(self, steps: list) -> list[VizEvent]:
        events: list[VizEvent] = []
        prev_vars: dict = {}
        _IGNORE_FUNCS = {"__init__", "__new__", "__repr__", "__str__"}

        for step in steps:
            if step.function in _IGNORE_FUNCS:
                prev_vars = dict(step.variables or {})
                continue
            curr_vars = step.variables or {}

            for var_name, curr_val in curr_vars.items():
                if var_name.startswith("__") or var_name == "self":
                    continue
                prev_val = prev_vars.get(var_name)

                # Detect chain length changes on list-head variables
                if _is_ll_node(curr_val):
                    curr_chain = _chain_values(curr_val)
                    if prev_val is not None and _is_ll_node(prev_val):
                        prev_chain = _chain_values(prev_val)
                        diff = len(curr_chain) - len(prev_chain)
                        if diff == 1:
                            # Find inserted value
                            new_vals = set(map(str, curr_chain)) - set(map(str, prev_chain))
                            inserted = new_vals.pop() if new_vals else curr_chain[-1]
                            events.append(VizEvent(
                                step=step.step, line=step.line,
                                type="ll_insert", structure=var_name,
                                payload={"node_value": inserted,
                                         "chain_length": len(curr_chain)},
                            ))
                        elif diff == -1:
                            removed_vals = set(map(str, prev_chain)) - set(map(str, curr_chain))
                            removed = removed_vals.pop() if removed_vals else prev_chain[-1]
                            events.append(VizEvent(
                                step=step.step, line=step.line,
                                type="ll_delete", structure=var_name,
                                payload={"node_value": removed,
                                         "chain_length": len(curr_chain)},
                            ))

                # Detect pointer traversal on pointer-named variables
                if (var_name.lower() in _LL_POINTER_NAMES
                        and _is_ll_node(curr_val)
                        and prev_val is not None
                        and _is_ll_node(prev_val)):
                    old_v = _node_value(prev_val)
                    new_v = _node_value(curr_val)
                    if old_v != new_v:
                        # Check if new node was the old node's next
                        old_next = prev_val.get("next")
                        is_next = (_is_ll_node(old_next)
                                   and _node_value(old_next) == new_v) if old_next else False
                        events.append(VizEvent(
                            step=step.step, line=step.line,
                            type="ll_traverse", structure=var_name,
                            payload={"pointer": var_name,
                                     "from_value": old_v,
                                     "to_value": new_v,
                                     "is_next": is_next},
                        ))

            prev_vars = dict(curr_vars)

        return events

    # ── 2. Tree visit detection ───────────────────────────────────────

    def _detect_tree_visits(self, steps: list) -> list[VizEvent]:
        events: list[VizEvent] = []
        visited_map: dict[str, list] = {}  # root_var -> list of visited values

        # Find root variables: tree-typed variables defined in module scope
        # (not function parameters like 'node', 'self', 'left', 'right')
        root_vars: set[str] = set()
        _SKIP_NAMES = {"self", "left", "right", "node", "current", "curr",
                       "prev", "p", "q", "parent", "child"}
        for step in steps:
            if step.function in ("<module>", "module"):
                for var_name, val in (step.variables or {}).items():
                    if _is_tree_node(val) and var_name.lower() not in _SKIP_NAMES:
                        root_vars.add(var_name)

        if not root_vars:
            return events

        # Track tree node visits: look at call events and line events
        # where a tree-node variable changes value
        # Skip constructor frames and internal variables
        _IGNORE_FUNCS = {"__init__", "__new__", "__repr__", "__str__"}
        prev_node_val: dict[str, Any] = {}  # var_name -> last seen node value

        for step in steps:
            if step.function in _IGNORE_FUNCS:
                continue
            curr_vars = step.variables or {}

            for var_name, curr_val in curr_vars.items():
                if var_name.startswith("__") or var_name == "self":
                    continue
                if var_name in root_vars:
                    continue
                if not _is_tree_node(curr_val):
                    continue

                new_v = _node_value(curr_val)
                if new_v is None:
                    continue

                old_v = prev_node_val.get(var_name)
                # Emit on new visit: value changed or call event (new frame)
                if new_v != old_v or step.event == "call":
                    root_name = self._find_tree_root(var_name, root_vars, curr_vars)
                    if root_name not in visited_map:
                        visited_map[root_name] = []
                    if new_v not in visited_map[root_name]:
                        visited_map[root_name].append(new_v)
                    events.append(VizEvent(
                        step=step.step, line=step.line,
                        type="tree_visit", structure=root_name,
                        payload={"node_value": new_v,
                                 "pointer": var_name,
                                 "visited": list(visited_map[root_name])},
                    ))
                    prev_node_val[var_name] = new_v

        return events

    def _find_tree_root(self, pointer_var: str, root_vars: set, variables: dict) -> str:
        """Find the most likely tree root variable for a given pointer."""
        # Prefer variable named 'root' or 'tree'
        for name in ("root", "tree"):
            if name in root_vars and name in variables:
                return name
        # Otherwise return first root variable in scope
        for name in root_vars:
            if name in variables:
                return name
        return pointer_var

    # ── 3. BFS/DFS pattern detection ─────────────────────────────────

    def _detect_traversal_pattern(self, steps: list) -> list[VizEvent]:
        events: list[VizEvent] = []
        prev_visited_vals: set = set()

        # Scan for graph + visited + frontier variables
        graph_var = None
        visited_var = None
        frontier_var = None
        mode = None  # "bfs" or "dfs"

        for step in steps:
            variables = step.variables or {}
            # Identify graph variable
            if graph_var is None:
                for name, val in variables.items():
                    if _is_graph_var(val):
                        graph_var = name
                        break

            # Identify visited variable
            if visited_var is None:
                for name, val in variables.items():
                    if name.lower() in _VISITED_NAMES:
                        if _extract_set_values(val) is not None or _extract_list_values(val) is not None:
                            visited_var = name
                            break

            # Identify frontier and mode
            if frontier_var is None:
                for name, val in variables.items():
                    nl = name.lower()
                    if nl in _QUEUE_NAMES:
                        frontier_var = name
                        mode = "bfs"
                        break
                    if nl in _STACK_NAMES:
                        frontier_var = name
                        mode = "dfs"
                        break

        # No graph in scope → skip
        if graph_var is None or visited_var is None:
            return events

        # Default to DFS if no frontier detected
        if mode is None:
            mode = "dfs"

        # Second pass: emit events when visited grows
        prev_visited: set = set()
        order = 0

        for step in steps:
            variables = step.variables or {}
            visited_val = variables.get(visited_var)
            if visited_val is None:
                continue

            curr_visited = _extract_set_values(visited_val)
            if curr_visited is None:
                lst = _extract_list_values(visited_val)
                if lst is not None:
                    curr_visited = set(lst)
                else:
                    continue

            new_nodes = curr_visited - prev_visited
            for node in sorted(new_nodes, key=str):
                order += 1
                # Get frontier state
                frontier_val = variables.get(frontier_var) if frontier_var else None
                frontier_list = _extract_list_values(frontier_val) if frontier_val else None

                events.append(VizEvent(
                    step=step.step, line=step.line,
                    type=f"{mode}_visit",
                    structure=graph_var,
                    payload={
                        "node": node,
                        "visited": sorted(curr_visited, key=str),
                        "order": order,
                        "frontier": frontier_list or [],
                    },
                ))

            prev_visited = set(curr_visited)

        return events

    # ── 4. Sliding window detection ──────────────────────────────────

    def _detect_sliding_window(self, steps: list) -> list[VizEvent]:
        events: list[VizEvent] = []

        # Find the array variable (longest list)
        array_var = None
        array_len = 0
        for step in steps:
            for name, val in (step.variables or {}).items():
                lst = _extract_list_values(val)
                if lst and len(lst) > array_len:
                    array_var = name
                    array_len = len(lst)

        if not array_var:
            return events

        # Find pointer pair
        pair = None
        for lname, rname in _WINDOW_PAIRS:
            found_l = found_r = False
            for step in steps:
                v = step.variables or {}
                if lname in v and isinstance(v[lname], int):
                    found_l = True
                if rname in v and isinstance(v[rname], int):
                    found_r = True
            if found_l and found_r:
                pair = (lname, rname)
                break

        if not pair:
            return events

        lname, rname = pair

        # Check if this is actually a converging pattern (not a window)
        # Sliding window: both pointers move in the same direction (both increase)
        # Converging: one increases overall while the other decreases
        vals_l = []
        vals_r = []
        for step in steps:
            v = step.variables or {}
            l_val = v.get(lname)
            r_val = v.get(rname)
            if isinstance(l_val, int) and isinstance(r_val, int):
                vals_l.append(l_val)
                vals_r.append(r_val)

        if len(vals_l) >= 3:
            net_dl = vals_l[-1] - vals_l[0]
            net_dr = vals_r[-1] - vals_r[0]
            # If one goes up and the other goes down → converging, not a window
            if (net_dl > 0 and net_dr < 0) or (net_dl < 0 and net_dr > 0):
                return []

        prev_l = prev_r = None
        for step in steps:
            v = step.variables or {}
            l_val = v.get(lname)
            r_val = v.get(rname)
            if not isinstance(l_val, int) or not isinstance(r_val, int):
                continue
            if r_val < l_val or l_val < 0:
                continue

            if l_val != prev_l or r_val != prev_r:
                events.append(VizEvent(
                    step=step.step, line=step.line,
                    type="window_move", structure=array_var,
                    payload={"left": l_val, "right": r_val,
                             "left_name": lname, "right_name": rname},
                ))
            prev_l, prev_r = l_val, r_val

        # Only keep if there are enough events to be a real window pattern
        if len(events) < 3:
            return []

        return events

    # ── 5. Two-pointer detection ─────────────────────────────────────

    def _detect_two_pointer(self, steps: list) -> list[VizEvent]:
        events: list[VizEvent] = []

        # Find the array variable
        array_var = None
        array_len = 0
        for step in steps:
            for name, val in (step.variables or {}).items():
                lst = _extract_list_values(val)
                if lst and len(lst) > array_len:
                    array_var = name
                    array_len = len(lst)

        if not array_var:
            return events

        # Check for fast/slow pattern
        events.extend(self._detect_fast_slow(steps, array_var))

        # Check for converging pattern
        events.extend(self._detect_converging(steps, array_var))

        return events

    def _detect_fast_slow(self, steps: list, array_var: str) -> list[VizEvent]:
        events: list[VizEvent] = []
        prev_slow = prev_fast = None
        consecutive = 0

        for step in steps:
            v = step.variables or {}
            slow = v.get("slow")
            fast = v.get("fast")
            if not isinstance(slow, int) or not isinstance(fast, int):
                continue

            if prev_slow is not None and prev_fast is not None:
                ds = slow - prev_slow
                df = fast - prev_fast
                # fast moves ~2x of slow, both forward
                if ds > 0 and df > 0 and df >= ds * 2 - 1:
                    consecutive += 1
                else:
                    consecutive = 0
            else:
                consecutive = 0

            if consecutive >= 1:
                events.append(VizEvent(
                    step=step.step, line=step.line,
                    type="two_pointer", structure=array_var,
                    payload={"pointers": [
                        {"name": "slow", "index": slow},
                        {"name": "fast", "index": fast},
                    ], "pattern": "fast_slow"},
                ))

            prev_slow, prev_fast = slow, fast

        if len(events) < 2:
            return []
        return events

    def _detect_converging(self, steps: list, array_var: str) -> list[VizEvent]:
        events: list[VizEvent] = []

        # Find a converging pair
        pair = None
        for lname, rname in _CONVERGE_PAIRS:
            found = False
            for step in steps:
                v = step.variables or {}
                if isinstance(v.get(lname), int) and isinstance(v.get(rname), int):
                    found = True
                    break
            if found:
                pair = (lname, rname)
                break

        if not pair:
            return events

        lname, rname = pair

        # Track overall direction: collect all (left, right) values over time
        history: list[tuple[int, int, int, int]] = []  # (step, line, l_val, r_val)
        for step in steps:
            v = step.variables or {}
            l_val = v.get(lname)
            r_val = v.get(rname)
            if isinstance(l_val, int) and isinstance(r_val, int):
                history.append((step.step, step.line, l_val, r_val))

        if len(history) < 3:
            return events

        # Check if overall trend is converging: left generally increases,
        # right generally decreases (or vice versa)
        first = history[0]
        last = history[-1]
        total_dl = last[2] - first[2]
        total_dr = last[3] - first[3]
        is_converging = (total_dl > 0 and total_dr < 0) or (total_dl < 0 and total_dr > 0)

        if not is_converging:
            return events

        # Emit events whenever either pointer changes
        prev_l = prev_r = None
        for step_num, line, l_val, r_val in history:
            if prev_l is not None and (l_val != prev_l or r_val != prev_r):
                events.append(VizEvent(
                    step=step_num, line=line,
                    type="two_pointer", structure=array_var,
                    payload={"pointers": [
                        {"name": lname, "index": l_val},
                        {"name": rname, "index": r_val},
                    ], "pattern": "converging"},
                ))
            prev_l, prev_r = l_val, r_val

        if len(events) < 2:
            return []
        return events

    # ── 6. Binary search detection ────────────────────────────────────

    def _detect_binary_search(self, steps: list) -> list[VizEvent]:
        """Detect binary search: left/right + mid variable."""
        events: list[VizEvent] = []
        array_var = None
        for step in steps:
            for name, val in (step.variables or {}).items():
                lst = _extract_list_values(val)
                if lst and len(lst) >= 3:
                    array_var = name
                    break
            if array_var:
                break
        if not array_var:
            return events

        has_mid = has_bounds = False
        for step in steps:
            v = step.variables or {}
            if 'mid' in v and isinstance(v['mid'], int):
                has_mid = True
            if any(k in v for k in ('left', 'lo', 'low')) and any(k in v for k in ('right', 'hi', 'high')):
                has_bounds = True
            if has_mid and has_bounds:
                break
        if not (has_mid and has_bounds):
            return events

        prev_mid = None
        for step in steps:
            v = step.variables or {}
            mid = v.get('mid')
            if not isinstance(mid, int):
                continue
            left = v.get('left', v.get('lo', v.get('low')))
            right = v.get('right', v.get('hi', v.get('high')))
            if not isinstance(left, int) or not isinstance(right, int):
                continue
            if mid != prev_mid:
                events.append(VizEvent(
                    step=step.step, line=step.line,
                    type="binary_search", structure=array_var,
                    payload={"mid": mid, "left": left, "right": right},
                ))
                prev_mid = mid

        return events if len(events) >= 2 else []

    # ── 7. Backtracking detection ─────────────────────────────────────

    def _detect_backtracking(self, steps: list) -> list[VizEvent]:
        """Detect backtracking: list variable that grows and shrinks (append+pop)."""
        events: list[VizEvent] = []
        _BT_NAMES = frozenset({"path", "current", "combination",
                               "subset", "perm", "track", "chosen", "curr"})
        candidate = None
        for step in steps:
            for name in (step.variables or {}):
                if name.lower() in _BT_NAMES:
                    lst = _extract_list_values((step.variables or {}).get(name))
                    if lst is not None:
                        candidate = name
                        break
            if candidate:
                break
        if not candidate:
            return events

        prev_len = None
        grows = shrinks = 0
        for step in steps:
            val = (step.variables or {}).get(candidate)
            if val is None:
                continue
            lst = _extract_list_values(val)
            if lst is None:
                continue
            cur_len = len(lst)
            if prev_len is not None:
                if cur_len > prev_len:
                    grows += 1
                    events.append(VizEvent(step=step.step, line=step.line,
                        type="backtrack_push", structure=candidate,
                        payload={"length": cur_len, "values": lst[:10]}))
                elif cur_len < prev_len:
                    shrinks += 1
                    events.append(VizEvent(step=step.step, line=step.line,
                        type="backtrack_pop", structure=candidate,
                        payload={"length": cur_len, "values": lst[:10]}))
            prev_len = cur_len

        return events if (grows >= 2 and shrinks >= 2) else []

    # ── 8. Prefix sum detection ───────────────────────────────────────

    def _detect_prefix_sum(self, steps: list) -> list[VizEvent]:
        """Detect prefix sum array building."""
        events: list[VizEvent] = []
        _PREFIX_NAMES = frozenset({"prefix", "prefix_sum", "cumsum", "presum", "pre_sum"})
        candidate = None
        for step in steps:
            for name in (step.variables or {}):
                if name.lower() in _PREFIX_NAMES:
                    candidate = name
                    break
            if candidate:
                break
        if not candidate:
            return events

        prev_len = 0
        for step in steps:
            val = (step.variables or {}).get(candidate)
            if val is None:
                continue
            lst = _extract_list_values(val)
            if lst is None or len(lst) <= prev_len:
                continue
            events.append(VizEvent(step=step.step, line=step.line,
                type="prefix_sum", structure=candidate,
                payload={"length": len(lst), "last_value": lst[-1] if lst else None}))
            prev_len = len(lst)

        return events if len(events) >= 2 else []

    # ── 9. Hash map counting pattern ──────────────────────────────────

    def _detect_hashmap_pattern(self, steps: list) -> list[VizEvent]:
        """Detect hash map frequency counting."""
        events: list[VizEvent] = []
        _MAP_NAMES = frozenset({"count", "counter", "freq", "frequency",
                                "char_count", "num_count", "char_map", "window_map"})
        candidate = None
        for step in steps:
            for name, val in (step.variables or {}).items():
                if name.lower() not in _MAP_NAMES:
                    continue
                if isinstance(val, dict) and val.get("__type__") == "dict":
                    candidate = name
                    break
                if isinstance(val, dict) and "__type__" not in val and len(val) > 0:
                    candidate = name
                    break
            if candidate:
                break
        if not candidate:
            return events

        prev_size = 0
        for step in steps:
            val = (step.variables or {}).get(candidate)
            if val is None:
                continue
            if isinstance(val, dict) and val.get("__type__") == "dict":
                cur_size = len(val.get("values", {}))
            elif isinstance(val, dict) and "__type__" not in val:
                cur_size = len(val)
            else:
                continue
            if cur_size != prev_size:
                events.append(VizEvent(step=step.step, line=step.line,
                    type="hashmap_update", structure=candidate,
                    payload={"size": cur_size}))
                prev_size = cur_size

        return events if len(events) >= 2 else []
