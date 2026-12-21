"""Sandboxed Python executor for safe computation."""

import ast
import sys
from typing import Any
from io import StringIO
import signal
from contextlib import contextmanager
import structlog

from agent.config import settings

logger = structlog.get_logger()


class TimeoutError(Exception):
    """Execution timeout error."""
    pass


class SandboxError(Exception):
    """Sandbox execution error."""
    pass


@contextmanager
def timeout(seconds: float):
    """Context manager for execution timeout."""
    def handler(signum, frame):
        raise TimeoutError(f"Execution timed out after {seconds} seconds")

    old_handler = signal.signal(signal.SIGALRM, handler)
    signal.setitimer(signal.ITIMER_REAL, seconds)
    try:
        yield
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)
        signal.signal(signal.SIGALRM, old_handler)


ALLOWED_BUILTINS = {
    "abs", "all", "any", "bool", "dict", "divmod", "enumerate",
    "filter", "float", "format", "frozenset", "int", "isinstance",
    "len", "list", "map", "max", "min", "pow", "print", "range",
    "reversed", "round", "set", "slice", "sorted", "str", "sum",
    "tuple", "type", "zip",
}

FORBIDDEN_NAMES = {
    "__import__", "eval", "exec", "compile", "open", "input",
    "globals", "locals", "vars", "dir", "getattr", "setattr",
    "delattr", "hasattr", "__builtins__", "__name__", "__doc__",
    "breakpoint", "memoryview", "object",
}


class SafetyChecker(ast.NodeVisitor):
    """AST visitor to check for unsafe operations."""

    def __init__(self):
        self.errors: list[str] = []

    def visit_Import(self, node):
        self.errors.append("Import statements not allowed")
        self.generic_visit(node)

    def visit_ImportFrom(self, node):
        self.errors.append("Import statements not allowed")
        self.generic_visit(node)

    def visit_Call(self, node):
        if isinstance(node.func, ast.Name):
            if node.func.id in FORBIDDEN_NAMES:
                self.errors.append(f"Function '{node.func.id}' not allowed")
        self.generic_visit(node)

    def visit_Attribute(self, node):
        if node.attr.startswith("_"):
            self.errors.append(f"Private attributes not allowed: {node.attr}")
        self.generic_visit(node)


class SandboxExecutor:
    """Execute Python code in a restricted sandbox."""

    def __init__(self):
        self.timeout = settings.sandbox_timeout

    def _check_code(self, code: str) -> list[str]:
        """Check code for safety issues."""
        try:
            tree = ast.parse(code)
        except SyntaxError as e:
            return [f"Syntax error: {e}"]

        checker = SafetyChecker()
        checker.visit(tree)
        return checker.errors

    def _get_safe_globals(self) -> dict[str, Any]:
        """Get a restricted globals dict."""
        import math

        safe_builtins = {
            name: getattr(__builtins__, name) if hasattr(__builtins__, name) else __builtins__[name]
            for name in ALLOWED_BUILTINS
            if hasattr(__builtins__, name) or (isinstance(__builtins__, dict) and name in __builtins__)
        }

        return {
            "__builtins__": safe_builtins,
            "math": math,
        }

    def execute(self, code: str, context: dict[str, Any] | None = None) -> dict[str, Any]:
        """Execute code in sandbox and return results."""
        # Check for safety issues
        errors = self._check_code(code)
        if errors:
            raise SandboxError(f"Code safety check failed: {'; '.join(errors)}")

        # Prepare execution environment
        globals_dict = self._get_safe_globals()
        locals_dict = context.copy() if context else {}

        # Capture output
        old_stdout = sys.stdout
        sys.stdout = captured = StringIO()

        try:
            with timeout(self.timeout):
                exec(code, globals_dict, locals_dict)

            output = captured.getvalue()

            # Extract result if last line is an expression
            result = locals_dict.get("result")

            return {
                "success": True,
                "output": output,
                "result": result,
                "locals": {k: v for k, v in locals_dict.items() if not k.startswith("_")},
            }

        except TimeoutError as e:
            logger.warning("Sandbox timeout", code=code[:100])
            raise SandboxError(str(e))

        except Exception as e:
            logger.warning("Sandbox execution error", error=str(e))
            raise SandboxError(f"Execution error: {e}")

        finally:
            sys.stdout = old_stdout

    async def execute_async(self, code: str, context: dict[str, Any] | None = None) -> dict[str, Any]:
        """Async wrapper for execute."""
        # In production, would use a process pool
        return self.execute(code, context)
