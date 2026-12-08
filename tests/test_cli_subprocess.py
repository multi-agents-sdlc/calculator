"""Testes de fumo do comando de consola executado como processo real.

Validam ``python -m app`` com o código-fonte no ``PYTHONPATH``, sem rede e sem
escritas em disco.
"""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

SRC_DIR = Path(__file__).resolve().parents[1] / "src"


def _run(args: list[str], *, log_level: str | None = None) -> subprocess.CompletedProcess[str]:
    env = {key: value for key, value in os.environ.items() if key != "APP_LOG_LEVEL"}
    env["PYTHONPATH"] = os.pathsep.join(
        filter(None, [str(SRC_DIR), env.get("PYTHONPATH", "")])
    )
    if log_level is not None:
        env["APP_LOG_LEVEL"] = log_level

    return subprocess.run(
        [sys.executable, "-m", "app", *args],
        capture_output=True,
        text=True,
        env=env,
        timeout=60,
        check=False,
    )


def test_module_help_exits_with_zero() -> None:
    result = _run(["--help"])

    assert result.returncode == 0
    assert "usage" in result.stdout.lower()
    assert "--version" in result.stdout
    assert result.stderr == ""


def test_module_version_exits_with_zero() -> None:
    result = _run(["--version"])

    assert result.returncode == 0
    assert result.stdout.strip()
    assert result.stderr == ""


def test_module_unknown_option_exits_with_two() -> None:
    result = _run(["--opcao-desconhecida"])

    assert result.returncode == 2
    assert result.stdout == ""
    assert "usage" in result.stderr.lower()


def test_module_logs_go_to_stderr_only() -> None:
    result = _run([], log_level="DEBUG")

    assert result.returncode == 0
    assert "DEBUG" not in result.stdout
    assert "DEBUG app.cli" in result.stderr


def test_module_invalid_level_warns_without_failing() -> None:
    result = _run([], log_level="invalido")

    assert result.returncode == 0
    assert "invalido" in result.stderr
    assert "a usar INFO" in result.stderr
    assert "DEBUG" not in result.stderr
