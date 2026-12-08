"""Testes do empacotamento: entry point de consola, metadados e execução real."""

from __future__ import annotations

import os
import subprocess
import sys
from importlib import metadata
from pathlib import Path

import pytest

from calculator.__main__ import main

DISTRIBUTION = "calculator"
SCRIPT_NAME = "calculator"
SRC_DIR = Path(__file__).resolve().parents[1] / "src"

DISTRIBUTION_INSTALLED = any(
    entry_point.name == SCRIPT_NAME for entry_point in metadata.entry_points(group="console_scripts")
)
requires_install = pytest.mark.skipif(
    not DISTRIBUTION_INSTALLED,
    reason='requer o pacote instalado (pip install -e ".[dev]")',
)


def _console_scripts() -> list[metadata.EntryPoint]:
    return [
        entry_point
        for entry_point in metadata.entry_points(group="console_scripts")
        if entry_point.name == SCRIPT_NAME
    ]


@requires_install
def test_console_script_is_registered() -> None:
    scripts = _console_scripts()

    assert scripts, "entry point de consola 'calculator' não está registado"
    assert scripts[0].value == "calculator.__main__:main"
    assert callable(scripts[0].load())


@requires_install
def test_console_script_targets_main() -> None:
    loaded = _console_scripts()[0].load()

    assert loaded is main


@requires_install
def test_metadata_expose_version_and_python_requirement() -> None:
    meta = metadata.metadata(DISTRIBUTION)

    assert meta["Version"] == "0.1.0"
    requires_python = meta["Requires-Python"]
    assert requires_python is not None
    assert ">=3.11" in requires_python


@requires_install
def test_dev_extra_declares_pytest_and_ruff() -> None:
    requirements = metadata.requires(DISTRIBUTION) or []
    dev_requirements = " ".join(req for req in requirements if 'extra == "dev"' in req)

    assert "pytest" in dev_requirements
    assert "ruff" in dev_requirements


def test_main_runs_without_arguments(capsys: pytest.CaptureFixture[str]) -> None:
    assert main([]) == 0
    assert "usage: calculator" in capsys.readouterr().out.lower()


def _run_module(*args: str) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    existing = env.get("PYTHONPATH")
    env["PYTHONPATH"] = f"{SRC_DIR}{os.pathsep}{existing}" if existing else str(SRC_DIR)
    return subprocess.run(
        [sys.executable, "-m", "calculator", *args],
        capture_output=True,
        text=True,
        env=env,
        timeout=60,
        check=False,
    )


def test_module_invocation_prints_help_and_exits_zero() -> None:
    result = _run_module()

    assert result.returncode == 0
    assert "usage: calculator" in result.stdout.lower()
    assert result.stderr == ""


def test_module_invocation_rejects_invalid_argument() -> None:
    result = _run_module("--opcao-invalida")

    assert result.returncode != 0
    assert result.stderr.strip()
    assert "Traceback" not in result.stderr


def test_module_invocation_separates_diagnostics_from_output() -> None:
    result = _run_module("-vv", "add", "1", "2")

    assert result.returncode == 0
    assert result.stdout.strip() == "3.0"
    assert "DEBUG" in result.stderr
