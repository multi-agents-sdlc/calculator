"""Testes base do esqueleto do projeto.

Cobrem o carregamento do pacote, o carregamento do ponto de entrada
``calculator.__main__`` e a árvore de ficheiros mínima esperada.
"""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

import calculator
from calculator import __main__ as package_main

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = PROJECT_ROOT / "src"

EXPECTED_FILES = (
    "src/calculator/__init__.py",
    "src/calculator/__main__.py",
    "tests/__init__.py",
    ".gitignore",
    ".python-version",
    "pyproject.toml",
    "README.md",
)


def test_package_is_importable_and_exposes_version() -> None:
    assert calculator.__name__ == "calculator"
    assert isinstance(calculator.__version__, str)
    assert calculator.__version__


def test_main_module_exposes_callable_entry_point() -> None:
    assert callable(package_main.main)


def test_main_returns_zero_exit_code() -> None:
    assert package_main.main() == 0


def test_python_dash_m_executes_entry_point() -> None:
    env = {**os.environ, "PYTHONPATH": str(SRC_DIR)}

    result = subprocess.run(
        [sys.executable, "-m", "calculator"],
        cwd=PROJECT_ROOT,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )

    assert result.returncode == 0
    assert result.stdout == ""
    assert "Traceback" not in result.stderr


def test_expected_skeleton_files_exist() -> None:
    missing = [relative for relative in EXPECTED_FILES if not (PROJECT_ROOT / relative).is_file()]

    assert missing == []


def test_gitignore_excludes_virtualenv_and_bytecode() -> None:
    patterns = (PROJECT_ROOT / ".gitignore").read_text(encoding="utf-8").splitlines()

    assert ".venv/" in patterns
    assert "__pycache__/" in patterns
    assert "*.py[cod]" in patterns
    assert ".pytest_cache/" in patterns
    assert ".ruff_cache/" in patterns
