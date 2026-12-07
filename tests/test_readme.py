"""Garante que o README documenta apenas o que está implementado."""

from __future__ import annotations

import re
import tomllib
from pathlib import Path

from app import cli
from app.logging_config import ENV_LOG_LEVEL

REPO_ROOT = Path(__file__).resolve().parents[1]
README = (REPO_ROOT / "README.md").read_text(encoding="utf-8")
PYPROJECT = tomllib.loads((REPO_ROOT / "pyproject.toml").read_text(encoding="utf-8"))

EXPECTED_FILES = (
    "pyproject.toml",
    "README.md",
    "src/app/__init__.py",
    "src/app/__main__.py",
    "src/app/cli.py",
    "src/app/logging_config.py",
    "tests/test_cli.py",
    "tests/test_logging.py",
    "tests/test_readme.py",
)


def test_readme_has_required_sections() -> None:
    for heading in (
        "## Pré-requisitos",
        "## Instalação",
        "## Execução",
        "## Configuração",
        "## Testes",
    ):
        assert heading in README, f"secção em falta no README: {heading}"


def test_readme_documents_python_version_from_pyproject() -> None:
    assert PYPROJECT["project"]["requires-python"] == ">=3.11"
    assert "3.11" in README


def test_readme_documents_install_commands() -> None:
    assert "python -m venv" in README
    assert 'pip install -e ".[dev]"' in README
    assert "pip install -e ." in README
    assert "dev" in PYPROJECT["project"]["optional-dependencies"]


def test_readme_console_script_matches_pyproject() -> None:
    scripts = PYPROJECT["project"]["scripts"]
    assert len(scripts) == 1

    ((command, target),) = scripts.items()
    module_path, function_name = target.split(":")

    assert command == cli.PROG
    assert module_path == "app.cli"
    assert callable(getattr(cli, function_name))
    assert f"{command} --help" in README
    assert f"{command} --version" in README


def test_readme_documents_module_entrypoint() -> None:
    assert (REPO_ROOT / "src" / "app" / "__main__.py").is_file()
    assert "python -m app" in README
    assert "python -m app --help" in README


def test_readme_documents_only_existing_cli_options() -> None:
    parser = cli.build_parser()
    known = {option for action in parser._actions for option in action.option_strings}
    documented = set(re.findall(r"`(--[a-z][a-z-]*)`", README))

    assert documented, "o README deve documentar as opções disponíveis"
    assert documented <= known, f"opções documentadas inexistentes: {documented - known}"


def test_readme_documents_log_level_env_var() -> None:
    assert ENV_LOG_LEVEL == "APP_LOG_LEVEL"
    assert ENV_LOG_LEVEL in README
    assert "DEBUG" in README
    assert "stderr" in README


def test_readme_documents_quality_tooling() -> None:
    dev_extra = " ".join(PYPROJECT["project"]["optional-dependencies"]["dev"])
    assert "pytest" in dev_extra
    assert "ruff" in dev_extra
    assert "pytest" in README
    assert "ruff" in README


def test_readme_directory_tree_matches_repository() -> None:
    for relative in EXPECTED_FILES:
        assert (REPO_ROOT / relative).is_file(), f"ficheiro em falta: {relative}"
        assert Path(relative).name in README, f"árvore do README não menciona: {relative}"
