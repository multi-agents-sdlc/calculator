"""Testes de integração: execução do pacote como módulo e contrato de empacotamento."""

from __future__ import annotations

import os
import subprocess
import sys
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
PYPROJECT = ROOT / "pyproject.toml"

TIMEOUT_SECONDS = 30


def _module_env() -> dict[str, str]:
    """Ambiente que torna ``calculator`` importável mesmo sem instalação prévia."""
    env = os.environ.copy()
    existing = env.get("PYTHONPATH")
    env["PYTHONPATH"] = os.pathsep.join(filter(None, [str(SRC), existing]))
    env["PYTHONIOENCODING"] = "utf-8"
    return env


def run_module(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, "-m", "calculator", *args],
        capture_output=True,
        text=True,
        env=_module_env(),
        timeout=TIMEOUT_SECONDS,
        check=False,
    )


def test_python_dash_m_without_arguments_prints_help() -> None:
    result = run_module()

    assert result.returncode == 0
    assert "usage: calculator" in result.stdout
    assert "Aplicação de consola Calculator" in result.stdout
    assert result.stderr == ""


def test_python_dash_m_with_version_prints_version() -> None:
    result = run_module("--version")

    assert result.returncode == 0
    assert result.stdout.strip() == "calculator 0.1.0"


def test_python_dash_m_with_unknown_argument_exits_with_two() -> None:
    result = run_module("--does-not-exist")

    assert result.returncode == 2
    assert "unrecognized arguments: --does-not-exist" in result.stderr
    assert "Traceback" not in result.stderr


def test_python_dash_m_with_verbose_keeps_stdout_clean() -> None:
    result = run_module("--verbose")

    assert result.returncode == 0
    assert result.stdout == ""
    assert "INFO calculator:" in result.stderr


def test_pyproject_declares_console_script() -> None:
    data = tomllib.loads(PYPROJECT.read_text(encoding="utf-8"))

    project = data["project"]
    assert project["name"] == "calculator"
    assert project["version"] == "0.1.0"
    assert project["requires-python"] == ">=3.11"
    assert project["scripts"]["calculator"] == "calculator.__main__:main"
    assert data["tool"]["setuptools"]["packages"]["find"]["where"] == ["src"]


def test_package_version_matches_pyproject() -> None:
    from calculator import __version__

    data = tomllib.loads(PYPROJECT.read_text(encoding="utf-8"))
    assert __version__ == data["project"]["version"]
