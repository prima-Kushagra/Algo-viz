"""
Safe Python code executor.
Runs user code in a subprocess with a hard timeout so the main server
process is never blocked or crashed by user code.
"""
import subprocess
import sys
import textwrap
from dataclasses import dataclass


@dataclass
class ExecutionResult:
    output: str
    error: str | None
    exit_code: int


# Modules that must not be importable in user code
_BLOCKED_IMPORTS = {
    "os", "sys", "subprocess", "shutil", "pathlib",
    "socket", "requests", "urllib", "http",
    "importlib", "builtins", "ctypes", "signal",
    "multiprocessing", "threading", "asyncio",
    "pickle", "shelve", "marshal",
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


def run_code(code: str, timeout: int = 10) -> ExecutionResult:
    """Execute *code* in an isolated subprocess and return the result."""
    full_code = _IMPORT_GUARD + "\n" + code

    try:
        proc = subprocess.run(
            [sys.executable, "-c", full_code],
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        return ExecutionResult(
            output=proc.stdout,
            error=proc.stderr.strip() or None,
            exit_code=proc.returncode,
        )
    except subprocess.TimeoutExpired:
        return ExecutionResult(
            output="",
            error=f"Execution timed out after {timeout} seconds.",
            exit_code=1,
        )
    except Exception as exc:
        return ExecutionResult(output="", error=str(exc), exit_code=1)
