"""Testes de configuração do projeto (empacotamento, pytest e documentação).

Validam, sem instalar o pacote, que a configuração declarada no ``pyproject.toml``
e no ``README.md`` corresponde ao que a suite e a documentação prometem.
"""

from __future__ import annotations

import tomllib
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parents[1]


def _load_pyproject() -> dict[str, Any]:
    with (PROJECT_ROOT / "pyproject.toml").open("rb") as pyproject_file:
        return tomllib.load(pyproject_file)


def test_pytest_is_configured_with_tests_path() -> None:
    """O pytest descobre a suite em ``tests`` sem configuração adicional."""
    options = _load_pyproject()["tool"]["pytest"]["ini_options"]

    assert options["testpaths"] == ["tests"]
    assert "src" in options["pythonpath"]


def test_console_script_points_to_main() -> None:
    """O comando de consola é exposto pelo entry point da aplicação."""
    scripts = _load_pyproject()["project"]["scripts"]

    assert scripts["calculator"] == "calculator.cli:main"


def test_package_requires_python_311_or_newer() -> None:
    """O projeto declara o pré-requisito documentado no README."""
    project = _load_pyproject()["project"]

    assert project["requires-python"] == ">=3.11"
    assert project["dependencies"] == []


def test_readme_documents_install_run_and_tests() -> None:
    """O README cobre pré-requisitos, instalação, execução e testes."""
    readme = (PROJECT_ROOT / "README.md").read_text(encoding="utf-8")

    assert "3.11" in readme
    assert "pip install -e" in readme
    assert "calculator" in readme
    assert "pytest" in readme
