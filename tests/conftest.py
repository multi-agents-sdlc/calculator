"""Shared helpers and fixtures for the automated test suite."""

import logging
import os
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

import pytest

from app.cli import main

REPO_ROOT = Path(__file__).resolve().parents[1]
LOG_LEVEL_ENV_VAR = "APP_LOG_LEVEL"
_HANDLER_MARKER = "_app_console_handler"


@dataclass(frozen=True)
class CliResult:
    """Result of an in-process CLI invocation."""

    code: int
    stdout: str
    stderr: str


@pytest.fixture(autouse=True)
def reset_app_logging():
    """Keep logging state isolated so test order never affects the outcome."""
    root = logging.getLogger()
    previous_level = root.level
    previous_handlers = [
        handler for handler in root.handlers if getattr(handler, _HANDLER_MARKER, False)
    ]
    try:
        yield
    finally:
        for handler in list(root.handlers):
            if getattr(handler, _HANDLER_MARKER, False):
                root.removeHandler(handler)
                handler.close()
        for handler in previous_handlers:
            if handler not in root.handlers:
                root.addHandler(handler)
        root.setLevel(previous_level)


@pytest.fixture
def run_cli(capsys):
    """Invoke ``app.cli.main`` in-process capturing stdout/stderr and exit code."""

    def _run(*args: str) -> CliResult:
        try:
            result = main(list(args))
        except SystemExit as exc:  # argparse exits for --help/--version/errors
            if exc.code is None:
                code = 0
            elif isinstance(exc.code, int):
                code = exc.code
            else:
                code = 1
        else:
            code = result
        captured = capsys.readouterr()
        return CliResult(code=code, stdout=captured.out, stderr=captured.err)

    return _run


@pytest.fixture
def clean_env(monkeypatch):
    """Environment for subprocess checks: no inherited APP_LOG_LEVEL, no bytecode."""
    monkeypatch.setenv("PYTHONDONTWRITEBYTECODE", "1")
    monkeypatch.setenv("PYTHONPATH", os.pathsep.join([str(REPO_ROOT)]))
    monkeypatch.delenv(LOG_LEVEL_ENV_VAR, raising=False)
    return monkeypatch


@pytest.fixture
def run_module(tmp_path, clean_env):
    """Run ``python -m app`` in a temporary working directory (integration check)."""

    def _run(*args: str) -> subprocess.CompletedProcess:
        env = dict(os.environ)
        env.pop(LOG_LEVEL_ENV_VAR, None)
        env["PYTHONDONTWRITEBYTECODE"] = "1"
        env["PYTHONPATH"] = str(REPO_ROOT)
        env["PYTHONPYCACHEPREFIX"] = str(tmp_path / "pycache")
        env["TMPDIR"] = str(tmp_path)
        return subprocess.run(
            [sys.executable, "-m", "app", *args],
            cwd=str(tmp_path),
            env=env,
            capture_output=True,
            text=True,
            timeout=60,
            check=False,
        )

    return _run
