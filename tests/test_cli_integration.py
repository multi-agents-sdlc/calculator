"""End to end checks of ``python -m app`` without network access.

The subprocess runs from a temporary working directory and bytecode writing is
disabled, so the test never writes outside temporary directories.
"""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

import app

SRC_DIR = Path(__file__).resolve().parents[1] / "src"


def _run(args: list[str], tmp_path: Path, extra_env: dict[str, str] | None = None) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    env.pop("APP_LOG_LEVEL", None)
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    env["PYTHONPATH"] = os.pathsep.join(
        part for part in (str(SRC_DIR), env.get("PYTHONPATH", "")) if part
    )
    if extra_env:
        env.update(extra_env)

    return subprocess.run(
        [sys.executable, "-m", "app", *args],
        cwd=str(tmp_path),
        env=env,
        capture_output=True,
        text=True,
        timeout=120,
        check=False,
    )


def test_module_help(tmp_path: Path) -> None:
    result = _run(["--help"], tmp_path)

    assert result.returncode == 0
    assert "usage:" in result.stdout
    assert "--version" in result.stdout
    assert result.stderr == ""


def test_module_version(tmp_path: Path) -> None:
    result = _run(["--version"], tmp_path)

    assert result.returncode == 0
    assert result.stdout.strip() == f"app {app.__version__}"


def test_module_unknown_option(tmp_path: Path) -> None:
    result = _run(["--invalido"], tmp_path)

    assert result.returncode == 2
    assert result.stdout == ""
    assert "usage:" in result.stderr


def test_module_logs_only_to_stderr(tmp_path: Path) -> None:
    result = _run([], tmp_path, {"APP_LOG_LEVEL": "DEBUG"})

    assert result.returncode == 0
    assert result.stdout == ""
    assert " DEBUG " in result.stderr
    assert "app.cli" in result.stderr


def test_module_invalid_level_warns_and_exits_zero(tmp_path: Path) -> None:
    result = _run([], tmp_path, {"APP_LOG_LEVEL": "invalido"})

    assert result.returncode == 0
    assert "invalido" in result.stderr
    assert " WARNING " in result.stderr
    assert result.stdout == ""
