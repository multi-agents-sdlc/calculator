"""Packaging metadata checks (version single source of truth, console script)."""

from __future__ import annotations

import tomllib
from pathlib import Path

import app
from app._version import __version__ as SOURCE_VERSION

PROJECT_ROOT = Path(__file__).resolve().parents[1]
PYPROJECT = PROJECT_ROOT / "pyproject.toml"


def _project_metadata() -> dict[str, object]:
    return tomllib.loads(PYPROJECT.read_text(encoding="utf-8"))["project"]


def test_source_version_matches_pyproject() -> None:
    assert _project_metadata()["version"] == SOURCE_VERSION


def test_distribution_name_matches_pyproject() -> None:
    assert _project_metadata()["name"] == app.DISTRIBUTION_NAME


def test_console_script_points_to_cli_main() -> None:
    scripts = _project_metadata()["scripts"]
    assert scripts["app"] == "app.cli:main"


def test_runtime_version_is_a_non_empty_string() -> None:
    assert isinstance(app.__version__, str)
    assert app.__version__.strip() != ""


def test_package_exposes_cli_module() -> None:
    from app import cli, config, logging_setup

    assert callable(cli.main)
    assert callable(config.load_log_level)
    assert callable(logging_setup.configure_logging)
