"""
Multi-language code executor.
Each language runs in a subprocess with a hard timeout.
"""
import os
import re
import subprocess
import sys
import shutil
import tempfile
import textwrap
from dataclasses import dataclass

from app.core.config import MAX_CODE_SIZE, MAX_OUTPUT_SIZE


@dataclass
class ExecutionResult:
    output: str
    error: str | None
    exit_code: int


def _validate_code(code: str) -> str | None:
    """Return error message if code is invalid, else None."""
    if len(code) > MAX_CODE_SIZE:
        return f"Code too large ({len(code)} bytes). Maximum is {MAX_CODE_SIZE} bytes."
    if not code.strip():
        return "No code provided."
    return None


def _truncate_output(text: str) -> str:
    """Truncate output if it exceeds the limit."""
    if len(text) <= MAX_OUTPUT_SIZE:
        return text
    return text[:MAX_OUTPUT_SIZE] + f"\n... (output truncated at {MAX_OUTPUT_SIZE} bytes)"


# ── Python sandbox ─────────────────────────────────────────────────────── #

_BLOCKED_IMPORTS = {
    "os", "sys", "subprocess", "shutil", "pathlib",
    "socket", "requests", "urllib", "http",
    "importlib", "builtins", "ctypes", "signal",
    "multiprocessing", "threading", "asyncio",
    "pickle", "shelve", "marshal",
    "code", "compile", "eval", "exec",
    "webbrowser", "tkinter", "turtle",
}

_IMPORT_GUARD = textwrap.dedent(f"""
import builtins as _builtins

_blocked = {_BLOCKED_IMPORTS!r}
_real_import = _builtins.__import__

def _safe_import(name, *args, **kwargs):
    root = name.split(".")[0]
    if root in _blocked:
        raise ImportError(f"Import of '{{name}}' is not allowed in the sandbox.")
    return _real_import(name, *args, **kwargs)

_builtins.__import__ = _safe_import
del _builtins, _blocked, _real_import
""")


def run_python(code: str, timeout: int = 10) -> ExecutionResult:
    """Execute Python code in an isolated subprocess."""
    err = _validate_code(code)
    if err:
        return ExecutionResult("", err, 1)

    full_code = _IMPORT_GUARD + "\n" + code
    try:
        proc = subprocess.run(
            [sys.executable, "-c", full_code],
            capture_output=True, text=True, timeout=timeout,
        )
        return ExecutionResult(
            output=_truncate_output(proc.stdout),
            error=proc.stderr.strip() or None,
            exit_code=proc.returncode,
        )
    except subprocess.TimeoutExpired:
        return ExecutionResult("", f"Execution timed out after {timeout} seconds.", 1)
    except Exception as exc:
        return ExecutionResult("", str(exc), 1)


# keep old name as alias so tracer.py / other callers still work
run_code = run_python


# ── Java executor ──────────────────────────────────────────────────────── #

def _detect_java_class(code: str) -> str:
    """Return the public class name found in the code, defaulting to 'Main'."""
    m = re.search(r'public\s+class\s+(\w+)', code)
    return m.group(1) if m else 'Main'


def run_java(code: str, timeout: int = 10) -> ExecutionResult:
    """Compile and run Java code via javac / java."""
    err = _validate_code(code)
    if err:
        return ExecutionResult("", err, 1)
    tmpdir = tempfile.mkdtemp()
    try:
        class_name = _detect_java_class(code)
        src = os.path.join(tmpdir, f"{class_name}.java")
        with open(src, 'w', encoding='utf-8') as f:
            f.write(code)

        # Compile
        compile_proc = subprocess.run(
            ['javac', src],
            capture_output=True, text=True, timeout=20,
        )
        if compile_proc.returncode != 0:
            return ExecutionResult("", compile_proc.stderr.strip(), 1)

        # Run
        run_proc = subprocess.run(
            ['java', '-cp', tmpdir, '-Xmx128m', class_name],
            capture_output=True, text=True, timeout=timeout,
        )
        return ExecutionResult(
            output=_truncate_output(run_proc.stdout),
            error=run_proc.stderr.strip() or None,
            exit_code=run_proc.returncode,
        )
    except FileNotFoundError:
        return ExecutionResult(
            "", "Java compiler (javac) not found. Please install a JDK and add it to PATH.", 1,
        )
    except subprocess.TimeoutExpired:
        return ExecutionResult("", f"Execution timed out after {timeout} seconds.", 1)
    except Exception as exc:
        return ExecutionResult("", str(exc), 1)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


# ── C++ executor ───────────────────────────────────────────────────────── #

def run_cpp(code: str, timeout: int = 10) -> ExecutionResult:
    """Compile and run C++ code via g++."""
    err = _validate_code(code)
    if err:
        return ExecutionResult("", err, 1)
    tmpdir = tempfile.mkdtemp()
    try:
        src = os.path.join(tmpdir, 'main.cpp')
        exe = os.path.join(tmpdir, 'main')

        with open(src, 'w', encoding='utf-8') as f:
            f.write(code)

        # Compile
        compile_proc = subprocess.run(
            ['g++', '-o', exe, src, '-std=c++17'],
            capture_output=True, text=True, timeout=20,
        )
        if compile_proc.returncode != 0:
            return ExecutionResult("", compile_proc.stderr.strip(), 1)

        # Run
        run_proc = subprocess.run(
            [exe],
            capture_output=True, text=True, timeout=timeout,
        )
        return ExecutionResult(
            output=_truncate_output(run_proc.stdout),
            error=run_proc.stderr.strip() or None,
            exit_code=run_proc.returncode,
        )
    except FileNotFoundError:
        return ExecutionResult(
            "", "C++ compiler (g++) not found. Please install GCC/MinGW and add it to PATH.", 1,
        )
    except subprocess.TimeoutExpired:
        return ExecutionResult("", f"Execution timed out after {timeout} seconds.", 1)
    except Exception as exc:
        return ExecutionResult("", str(exc), 1)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


# ── router ─────────────────────────────────────────────────────────────── #

def run_code_for_language(code: str, language: str, timeout: int = 10) -> ExecutionResult:
    """Dispatch to the correct executor based on language."""
    if language == 'java':
        return run_java(code, timeout)
    if language in ('cpp', 'c++'):
        return run_cpp(code, timeout)
    return run_python(code, timeout)
