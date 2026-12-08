"""Tests for the command line interface: help, version, errors and boot."""

import importlib.metadata
import re

import pytest

from app import APP_NAME, __version__
from app.cli import DESCRIPTION
from app.config import LOG_LEVEL_ENV_VAR

TIMESTAMP_LINE = re.compile(
    r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4} ",
    re.MULTILINE,
)


def declared_version() -> str:
    """Version from the installed distribution metadata, with dev fallback."""
    try:
        return importlib.metadata.version("app")
    except importlib.metadata.PackageNotFoundError:  # pragma: no cover - dev checkout
        return __version__


def test_help_exits_zero_and_lists_description_and_options(run_cli):
    result = run_cli("--help")

    assert result.code == 0
    assert DESCRIPTION in result.stdout
    assert "--version" in result.stdout
    assert "--log-level" in result.stdout
    assert result.stderr == ""


def test_version_prints_metadata_version(run_cli):
    result = run_cli("--version")

    assert result.code == 0
    assert result.stdout.strip() == f"{APP_NAME} {declared_version()}"
    assert result.stderr == ""


def test_unknown_option_exits_with_usage_error(run_cli):
    result = run_cli("--does-not-exist")

    assert result.code == 2
    assert "usage:" in result.stderr.lower()
    assert "--does-not-exist" in result.stderr
    assert result.stdout == ""


def test_invalid_log_level_option_exits_with_usage_error(run_cli):
    result = run_cli("--log-level", "NOPE")

    assert result.code == 2
    assert "usage:" in result.stderr.lower()
    assert result.stdout == ""


def test_plain_run_exits_zero(run_cli, monkeypatch):
    monkeypatch.delenv(LOG_LEVEL_ENV_VAR, raising=False)

    result = run_cli()

    assert result.code == 0
    assert result.stdout == ""
    assert " INFO app " in result.stderr


def test_debug_level_env_enables_debug_messages_on_stderr(run_cli, monkeypatch):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "DEBUG")

    result = run_cli()

    assert result.code == 0
    assert "DEBUG app " in result.stderr
    assert TIMESTAMP_LINE.search(result.stderr) is not None


def test_invalid_level_env_warns_and_still_runs(run_cli, monkeypatch):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "loud")

    result = run_cli()

    assert result.code == 0
    assert "WARNING app.config " in result.stderr
    assert LOG_LEVEL_ENV_VAR in result.stderr
    assert "DEBUG app " not in result.stderr


def test_log_level_option_overrides_environment(run_cli, monkeypatch):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "DEBUG")

    result = run_cli("--log-level", "error")

    assert result.code == 0
    assert "DEBUG app " not in result.stderr
    assert "INFO app " not in result.stderr


def test_console_script_entry_point_is_registered():
    try:
        distribution = importlib.metadata.distribution("app")
    except importlib.metadata.PackageNotFoundError:
        pytest.skip("distribution 'app' is not installed (run 'pip install -e .[dev]')")

    scripts = {
        entry_point.name: entry_point.value
        for entry_point in distribution.entry_points
        if entry_point.group == "console_scripts"
    }

    assert scripts.get(APP_NAME) == "app.cli:main"


def test_module_entrypoint_help(run_module):
    completed = run_module("--help")

    assert completed.returncode == 0
    assert DESCRIPTION in completed.stdout
    assert completed.stderr == ""


def test_module_entrypoint_unknown_option(run_module):
    completed = run_module("--nope")

    assert completed.returncode == 2
    assert "usage:" in completed.stderr.lower()
    assert completed.stdout == ""
