"""Testes de empacotamento: declaracao do ponto de entrada e do pacote."""

from __future__ import annotations

import tomllib
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]

with (PROJECT_ROOT / "pyproject.toml").open("rb") as handle:
    PYPROJECT = tomllib.load(handle)


def test_project_declares_console_script_pointing_to_cli() -> None:
    scripts = PYPROJECT["project"]["scripts"]

    assert scripts["calculator"] == "calculator.cli:console_entry"


def test_project_requires_python_311_or_newer() -> None:
    assert PYPROJECT["project"]["requires-python"] == ">=3.11"


def test_src_layout_is_used_for_packaging() -> None:
    assert PYPROJECT["tool"]["setuptools"]["package-dir"][""] == "src"
    assert (PROJECT_ROOT / "src" / "calculator" / "cli.py").is_file()


def test_console_entry_is_importable_and_callable() -> None:
    from calculator.cli import console_entry

    assert callable(console_entry)
