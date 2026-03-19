"""
Java step-by-step tracer using source-level instrumentation.

Strategy
--------
1. Parse Java source with `javalang` to locate methods, parameters,
   variable declarations, and statement positions.
2. Build a list of injection points (line → tracker call) that reference
   every variable in scope at that point.
3. Prepend a self-contained __Tracker helper class.
4. Compile with javac, run with java, parse JSON lines from stderr.
5. Return TraceStep objects identical to the Python tracer output.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import tempfile
from dataclasses import dataclass, field
from typing import Any, Optional

try:
    import javalang
    HAS_JAVALANG = True
except ImportError:
    HAS_JAVALANG = False

from app.tracer.tracer import TraceStep


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def trace_java(code: str, max_steps: int = 1000) -> tuple[list[TraceStep], list, str | None]:
    """
    Instrument and execute Java code; return (trace_steps, code_events, error_or_None).
    """
    if not HAS_JAVALANG:
        return [], [], "javalang library not installed (pip install javalang)"

    try:
        instrumented, class_name = _instrument(code, max_steps)
    except javalang.parser.JavaSyntaxError as exc:
        return [], [], f"Java SyntaxError: {exc}"
    except Exception as exc:
        return [], [], f"Instrumentation error: {exc}"

    steps, error = _compile_and_run(instrumented, class_name)

    # Post-process: add changed_variables and detect code events
    from .code_events import diff_snapshots, ChangeDetector
    prev_snap: dict = {}
    for step in steps:
        changed = diff_snapshots(prev_snap, step.variables)
        step.changed_variables = changed
        prev_snap = step.variables

    detector = ChangeDetector()  # No AST comparisons for Java (would need javalang)
    code_events = detector.detect(steps)

    return steps, code_events, error


# ---------------------------------------------------------------------------
# __Tracker Java helper class  (injected into every instrumented file)
# ---------------------------------------------------------------------------

_TRACKER_CLASS = r"""
class __Tracker {
    static int _step = 0;
    static int _max = 1000;

    static void record(int line, String event, String fn, String varsJson) {
        if (_step >= _max) return;
        System.err.println(
            "{\"step\":" + _step +
            ",\"line\":"  + line  +
            ",\"event\":\"" + event + "\"" +
            ",\"function\":\"" + fn + "\"" +
            ",\"variables\":" + varsJson + "}"
        );
        _step++;
    }

    /* ---- JSON value helpers ---- */
    static String _v(int    x) { return String.valueOf(x); }
    static String _v(long   x) { return String.valueOf(x); }
    static String _v(double x) { return String.valueOf(x); }
    static String _v(float  x) { return String.valueOf(x); }
    static String _v(boolean x){ return String.valueOf(x); }
    static String _v(char   x) { return "\"" + x + "\""; }
    static String _v(String x) {
        if (x == null) return "null";
        return "\"" + x.replace("\\","\\\\").replace("\"","\\\"") + "\"";
    }
    static String _v(int[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if(i>0) sb.append(","); sb.append(arr[i]); }
        return sb.append("]").toString();
    }
    static String _v(double[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if(i>0) sb.append(","); sb.append(arr[i]); }
        return sb.append("]").toString();
    }
    static String _v(char[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if(i>0) sb.append(","); sb.append("\"").append(arr[i]).append("\""); }
        return sb.append("]").toString();
    }
    static String _v(String[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) {
            if (i > 0) sb.append(",");
            sb.append("\"").append(arr[i].replace("\"","\\\"")).append("\"");
        }
        return sb.append("]").toString();
    }
    static String _vItem(Object item) {
        if (item == null) return "null";
        if (item instanceof Number || item instanceof Boolean) return String.valueOf(item);
        if (item instanceof int[]) return _v((int[]) item);
        if (item instanceof double[]) return _v((double[]) item);
        if (item instanceof String[]) return _v((String[]) item);
        if (item instanceof java.util.List || item instanceof java.util.Set
            || item instanceof java.util.Queue || item instanceof java.util.Deque
            || item instanceof java.util.Map || item instanceof java.util.Stack) return _v(item);
        return "\"" + String.valueOf(item).replace("\\","\\\\").replace("\"","\\\"") + "\"";
    }
    static String _v(int[][] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if(i>0) sb.append(","); sb.append(_v(arr[i])); }
        return sb.append("]").toString();
    }
    static String _v(long[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if(i>0) sb.append(","); sb.append(arr[i]); }
        return sb.append("]").toString();
    }
    static String _v(boolean[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) { if(i>0) sb.append(","); sb.append(arr[i]); }
        return sb.append("]").toString();
    }
    static String _v(Object x) {
        if (x == null) return "null";
        if (x instanceof java.util.Map) {
            java.util.Map<?,?> map = (java.util.Map<?,?>) x;
            StringBuilder sb = new StringBuilder("{\"__type__\":\"dict\",\"values\":{");
            boolean first = true;
            for (java.util.Map.Entry<?,?> e : map.entrySet()) {
                if (!first) sb.append(","); first = false;
                sb.append("\"").append(String.valueOf(e.getKey()).replace("\"","\\\"")).append("\":");
                sb.append(_vItem(e.getValue()));
            }
            return sb.append("}}").toString();
        }
        if (x instanceof java.util.Set) {
            java.util.Set<?> set = (java.util.Set<?>) x;
            StringBuilder sb = new StringBuilder("{\"__type__\":\"set\",\"values\":[");
            boolean first = true;
            for (Object item : set) {
                if (!first) sb.append(","); first = false;
                sb.append(_vItem(item));
            }
            return sb.append("]}").toString();
        }
        if (x instanceof java.util.Stack) {
            java.util.Stack<?> st = (java.util.Stack<?>) x;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < st.size(); i++) {
                if (i > 0) sb.append(",");
                sb.append(_vItem(st.get(i)));
            }
            return sb.append("]").toString();
        }
        if (x instanceof java.util.List) {
            java.util.List<?> lst = (java.util.List<?>) x;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < lst.size(); i++) {
                if (i > 0) sb.append(",");
                sb.append(_vItem(lst.get(i)));
            }
            return sb.append("]").toString();
        }
        if (x instanceof java.util.Queue || x instanceof java.util.Deque) {
            java.util.Collection<?> col = (java.util.Collection<?>) x;
            StringBuilder sb = new StringBuilder("[");
            boolean first = true;
            for (Object item : col) {
                if (!first) sb.append(","); first = false;
                sb.append(_vItem(item));
            }
            return sb.append("]").toString();
        }
        if (x.getClass().isArray()) {
            int len = java.lang.reflect.Array.getLength(x);
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < len; i++) {
                if (i > 0) sb.append(",");
                sb.append(_vItem(java.lang.reflect.Array.get(x, i)));
            }
            return sb.append("]").toString();
        }
        String s = String.valueOf(x);
        return "\"" + s.replace("\\","\\\\").replace("\"","\\\"") + "\"";
    }

    /* ---- vars-object builder ---- */
    static String _vars(String... kvs) {
        StringBuilder sb = new StringBuilder("{");
        for (int i = 0; i < kvs.length - 1; i += 2) {
            if (i > 0) sb.append(",");
            sb.append("\"").append(kvs[i]).append("\":").append(kvs[i+1]);
        }
        return sb.append("}").toString();
    }
}
"""

# ---------------------------------------------------------------------------
# Instrumentation
# ---------------------------------------------------------------------------

@dataclass
class _Injection:
    after_line: int          # inject after this 1-based source line (insert before line after_line+1)
    code: str                # the tracker call (no trailing newline)
    before: bool = False     # if True, inject BEFORE after_line (i.e. after after_line - 1)


class _Instrumenter:
    """
    Walks the javalang AST and collects injection points.
    An injection is placed *after* the statement on `after_line`.
    """

    def __init__(self, source_lines: list[str]):
        self.lines = source_lines
        self.injections: list[_Injection] = []

    # ------------------------------------------------------------------ #
    #  Entry                                                               #
    # ------------------------------------------------------------------ #

    def walk(self, tree: Any) -> None:
        for _, node in tree:
            if isinstance(node, javalang.tree.ClassDeclaration):
                for method in (node.methods or []):
                    self._method(method)

    # ------------------------------------------------------------------ #
    #  Method                                                              #
    # ------------------------------------------------------------------ #

    def _method(self, method: Any) -> None:
        fn = method.name
        params = method.parameters or []
        param_names = [p.name for p in params]

        if not method.body:
            return

        # Scope starts with parameters
        scope: dict[str, str] = {}
        for p in params:
            scope[p.name] = _type_tag(p.type)

        # Emit "call" event at first line of body
        body_start = _first_line(method.body)
        if body_start:
            self._emit(body_start - 1, "call", fn, list(scope.keys()))

        self._stmts(method.body, fn, scope)

    # ------------------------------------------------------------------ #
    #  Statement list                                                      #
    # ------------------------------------------------------------------ #

    def _stmts(self, stmts: list, fn: str, scope: dict) -> None:
        if not stmts:
            return
        for stmt in stmts:
            self._stmt(stmt, fn, scope, inline_branch=False)

    def _stmt(self, stmt: Any, fn: str, scope: dict, inline_branch: bool = False) -> None:
        if stmt is None:
            return

        # Variable declaration(s)
        if isinstance(stmt, (javalang.tree.LocalVariableDeclaration,
                             javalang.tree.VariableDeclaration)):
            line = _node_line(stmt)
            for decl in (stmt.declarators or []):
                decl_name = getattr(decl, 'name', None)
                if decl_name:
                    scope[decl_name] = _type_tag(getattr(stmt, 'type', None))
            if line:
                self._emit(line, "line", fn, list(scope.keys()))
            return

        # Expression statement (assignment, method call, i++, etc.)
        if isinstance(stmt, javalang.tree.StatementExpression):
            line = _node_line(stmt)
            if line:
                self._emit(line, "line", fn, list(scope.keys()))
            return

        # Return statement — inject BEFORE the return so it's not unreachable.
        # Skip if this return is inlined as a single-line branch (e.g. if (x) return y;)
        # because the injection would be placed outside the branch and always fire.
        if isinstance(stmt, javalang.tree.ReturnStatement):
            if not inline_branch:
                line = _node_line(stmt)
                if line:
                    self._emit(line, "return", fn, list(scope.keys()), before=True)
            return

        # for (init; cond; update) { body }
        if isinstance(stmt, javalang.tree.ForStatement):
            ctrl = stmt.control
            # Loop-init variables are scoped to the loop — use a child scope
            loop_scope = dict(scope)
            init_vars: list[str] = []
            if hasattr(ctrl, 'init') and ctrl.init and \
               isinstance(ctrl.init, (javalang.tree.LocalVariableDeclaration,
                                      javalang.tree.VariableDeclaration)):
                for decl in (ctrl.init.declarators or []):
                    decl_name = getattr(decl, 'name', None)
                    if decl_name:
                        loop_scope[decl_name] = _type_tag(getattr(ctrl.init, 'type', None))
                        init_vars.append(decl_name)

            # Enhanced for (for-each)
            if hasattr(ctrl, 'var') and ctrl.var:
                var_name = getattr(ctrl.var, 'name', None)
                if var_name:
                    loop_scope[var_name] = _type_tag(getattr(ctrl.var, 'type', None))
                    init_vars.append(var_name)

            body = stmt.body
            is_block = body and hasattr(body, 'statements')

            line = _node_line(stmt)
            if line and is_block:
                # Only emit for the for-header when body is a block { ... }
                # For single-statement bodies (no braces), the injected call
                # would land between the for-header and its body, breaking syntax.
                self._emit(line, "line", fn, list(scope.keys()))

            if body:
                body_scope = dict(loop_scope)
                if isinstance(body, list):
                    self._stmts(body, fn, body_scope)
                elif is_block:
                    self._stmts(body.statements, fn, body_scope)
                # else: single-statement body (no braces) — skip entirely
                # to avoid injecting between for-header and its body statement
            return

        # while { body }
        if isinstance(stmt, javalang.tree.WhileStatement):
            body = stmt.body
            is_block = body and hasattr(body, 'statements')
            line = _node_line(stmt)
            if line and is_block:
                self._emit(line, "line", fn, list(scope.keys()))
            if body:
                body_scope = dict(scope)
                if isinstance(body, list):
                    self._stmts(body, fn, body_scope)
                elif is_block:
                    self._stmts(body.statements, fn, body_scope)
                # else: single-statement body — skip to avoid injection issues
            return

        # if / else
        if isinstance(stmt, javalang.tree.IfStatement):
            line = _node_line(stmt)
            if line:
                self._emit(line, "line", fn, list(scope.keys()))
            # then branch (create child scope copy so vars don't leak)
            then_scope = dict(scope)
            then = stmt.then_statement
            if then:
                is_block = hasattr(then, 'statements')
                if is_block:
                    self._stmts(then.statements, fn, then_scope)
                else:
                    # single-statement branch — mark as inline so return-inject is skipped
                    self._stmt(then, fn, then_scope, inline_branch=True)
            # else branch
            else_scope = dict(scope)
            else_ = stmt.else_statement
            if else_:
                is_block = hasattr(else_, 'statements')
                if is_block:
                    self._stmts(else_.statements, fn, else_scope)
                else:
                    self._stmt(else_, fn, else_scope, inline_branch=True)
            return

        # Block statement  { ... }
        if isinstance(stmt, javalang.tree.BlockStatement):
            self._stmts(stmt.statements if hasattr(stmt, 'statements') else [], fn, scope)
            return

        # Try statement
        if hasattr(stmt, 'block') and hasattr(stmt, 'catches'):
            if stmt.block:
                self._stmts(stmt.block, fn, scope)
            for catch in (stmt.catches or []):
                if catch.block:
                    self._stmts(catch.block, fn, scope)
            return

    # ------------------------------------------------------------------ #
    #  Emit helper                                                         #
    # ------------------------------------------------------------------ #

    def _emit(self, line: int, event: str, fn: str, var_names: list[str],
              before: bool = False) -> None:
        indent = _leading_indent(self.lines, line)
        kvs = ", ".join(
            f'"{ n }", __Tracker._v({ n })'
            for n in var_names
            if n and re.match(r'^[A-Za-z_]\w*$', n)
        )
        vars_expr = f'__Tracker._vars({kvs})' if kvs else '"{}"'
        call = f'{indent}__Tracker.record({line}, "{event}", "{fn}", {vars_expr});'
        after = (line - 1) if before else line
        self.injections.append(_Injection(after_line=after, code=call))


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _node_line(node: Any) -> int | None:
    if node is None:
        return None
    pos = getattr(node, 'position', None)
    return pos[0] if pos else None


def _first_line(stmts: list) -> int | None:
    for s in stmts:
        line = _node_line(s)
        if line:
            return line
    return None


def _type_tag(t: Any) -> str:
    if t is None:
        return "Object"
    name = getattr(t, 'name', None)
    if not name:
        return str(t) if t else "Object"
    # Append array dimensions if present (e.g. int[][] → "int[][]")
    dims = getattr(t, 'dimensions', None)
    if dims:
        name += '[]' * len(dims)
    return name


def _leading_indent(lines: list[str], after_line: int) -> str:
    """Return the indentation of the source line at after_line."""
    if after_line <= len(lines):
        m = re.match(r'^(\s*)', lines[after_line - 1])
        return m.group(1) if m else ''
    return ''


# ---------------------------------------------------------------------------
# Apply injections to source
# ---------------------------------------------------------------------------

def _apply_injections(source_lines: list[str], injections: list[_Injection]) -> str:
    """
    Apply injections from bottom to top so earlier insertions don't shift later indices.
    For multiple injections at the same after_line, preserve their logical order
    (first-collected = first in output) by inserting them in reverse.
    """
    from collections import defaultdict

    by_line: dict[int, list[str]] = defaultdict(list)
    for inj in injections:
        by_line[inj.after_line].append(inj.code)

    lines = list(source_lines)
    for after_line in sorted(by_line.keys(), reverse=True):
        codes = by_line[after_line]
        # Insert in reversed order so the first code ends up first in the output
        for code in reversed(codes):
            lines.insert(after_line, code)

    return '\n'.join(lines)


# ---------------------------------------------------------------------------
# Detect the public class name
# ---------------------------------------------------------------------------

def _detect_class_name(code: str) -> str:
    m = re.search(r'\bpublic\s+class\s+(\w+)', code)
    if m:
        return m.group(1)
    m = re.search(r'\bclass\s+(\w+)', code)
    if m:
        return m.group(1)
    return "Main"


# ---------------------------------------------------------------------------
# Full instrumentation pipeline
# ---------------------------------------------------------------------------

def _instrument(code: str, max_steps: int) -> tuple[str, str]:
    source_lines = code.splitlines()
    tree = javalang.parse.parse(code)

    instrumenter = _Instrumenter(source_lines)
    instrumenter.walk(tree)

    instrumented_source = _apply_injections(source_lines, instrumenter.injections)

    # Replace MAX placeholder in tracker
    tracker = _TRACKER_CLASS.replace(
        "static int _max = 1000;",
        f"static int _max = {max_steps};"
    )

    class_name = _detect_class_name(code)

    # Insert __Tracker AFTER all import/package lines so imports stay at top
    instr_lines = instrumented_source.splitlines()
    insert_at = 0
    for i, ln in enumerate(instr_lines):
        stripped = ln.strip()
        if stripped.startswith('import ') or stripped.startswith('package '):
            insert_at = i + 1

    instr_lines.insert(insert_at, tracker)
    full_source = '\n'.join(instr_lines)
    return full_source, class_name


# ---------------------------------------------------------------------------
# Compile & run
# ---------------------------------------------------------------------------

def _compile_and_run(source: str, class_name: str) -> tuple[list[TraceStep], str | None]:
    with tempfile.TemporaryDirectory() as tmpdir:
        src_file = os.path.join(tmpdir, f"{class_name}.java")
        with open(src_file, 'w', encoding='utf-8') as f:
            f.write(source)

        # Compile
        javac = subprocess.run(
            ['javac', src_file],
            capture_output=True, text=True, timeout=15
        )
        if javac.returncode != 0:
            err = javac.stderr.strip()
            # Trim tmpdir path from error messages
            err = err.replace(tmpdir + os.sep, '')
            return [], f"Compilation error:\n{err}"

        # Run
        java = subprocess.run(
            ['java', '-cp', tmpdir, class_name],
            capture_output=True, text=True, timeout=10
        )

        steps = _parse_steps(java.stderr)
        error: str | None = None

        if java.returncode != 0:
            stderr_lines = [l for l in java.stderr.splitlines()
                            if not l.startswith('{"step"')]
            if stderr_lines:
                error = '\n'.join(stderr_lines).strip()

        return steps, error


# ---------------------------------------------------------------------------
# Parse JSON lines into TraceStep objects
# ---------------------------------------------------------------------------

_OBJ_REF_RE = re.compile(r'^\[*L?[\w.$]+;?@[0-9a-f]+$')


def _clean_vars(variables: dict) -> dict:
    """Remove unserializable Java object-reference strings (e.g. [Ljava.lang.String;@...)."""
    return {
        k: v for k, v in variables.items()
        if not (isinstance(v, str) and _OBJ_REF_RE.match(v))
    }


def _parse_steps(stderr: str) -> list[TraceStep]:
    steps: list[TraceStep] = []
    for line in stderr.splitlines():
        line = line.strip()
        if not line.startswith('{'):
            continue
        try:
            obj = json.loads(line)
        except json.JSONDecodeError:
            continue

        steps.append(TraceStep(
            step=obj.get('step', len(steps)),
            line=obj.get('line', 0),
            event=obj.get('event', 'line'),
            function=obj.get('function', '<main>'),
            variables=_clean_vars(obj.get('variables', {})),
            return_value=obj.get('return_value'),
            exception=obj.get('exception'),
        ))
    return steps
