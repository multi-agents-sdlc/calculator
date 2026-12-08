"""Testes que garantem a configuracao de lint e formatacao com ruff."""

from __future__ import annotations

import shutil
import subprocess
import sys
import tomllib
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]
PYPROJECT_PATH = REPO_ROOT / "pyproject.toml"

PROBE_SOURCE = "import os\n"


def load_pyproject() -> dict:
    with PYPROJECT_PATH.open("rb") as handle:
        return tomllib.load(handle)


def ruff_available() -> bool:
    if shutil.which("ruff") is not None:
        return True
    result = subprocess.run(
        [sys.executable, "-m", "ruff", "--version"],
        cwd=REPO_ROOT,
        capture_output=True,
        check=False,
    )
    return result.returncode == 0


def ruff_command(*args: str) -> list[str]:
    executable = shutil.which("ruff")
    if executable is not None:
        return [executable, *args]
    return [sys.executable, "-m", "ruff", *args]


pytestmark = pytest.mark.skipif(
    not ruff_available(),
    reason="ruff nao esta instalado neste ambiente (pip install -e '.[dev]')",
)


def test_ruff_configuration_matches_python_311() -> None:
    ruff_config = load_pyproject()["tool"]["ruff"]

    assert ruff_config["line-length"] == 100
    assert ruff_config["target-version"] == "py311"
    assert set(ruff_config["lint"]["select"]) >= {"E", "F", "I"}
    assert ruff_config["format"]["quote-style"] == "double"


def test_ruff_check_is_clean() -> None:
    result = subprocess.run(
        ruff_command("check", "--no-cache", "."),
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        check=False,
    )

    assert result.returncode == 0, result.stdout + result.stderr


def test_ruff_format_check_is_clean() -> None:
    result = subprocess.run(
        ruff_command("format", "--check", "--no-cache", "."),
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        check=False,
    )

    assert result.returncode == 0, result.stdout + result.stderr


def test_ruff_check_reports_unused_import() -> None:
    result = subprocess.run(
        ruff_command(
            "check",
            "--no-cache",
            "--stdin-filename",
            "src/calculator/_probe_unused_import.py",
            "-",
        ),
        cwd=REPO_ROOT,
        input=PROBE_SOURCE,
        capture_output=True,
        text=True,
        check=False,
    )

    assert result.returncode != 0
    assert "F401" in result.stdout + result.stderr
