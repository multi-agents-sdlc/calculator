"""Tests for the CLI behaviour (argument handling and configuration wiring)."""

from __future__ import annotations

import logging

import pytest

import app
from app.cli import build_parser, main


def test_help_prints_description_and_options_and_exits_zero(
    capsys: pytest.CaptureFixture[str],
) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--help"])

    assert excinfo.value.code == 0
    out = capsys.readouterr().out
    assert "usage:" in out
    assert "Console application skeleton" in out
    assert "--version" in out
    assert "-h" in out


def test_version_prints_package_version_and_exits_zero(
    capsys: pytest.CaptureFixture[str],
) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--version"])

    assert excinfo.value.code == 0
    assert capsys.readouterr().out.strip() == f"app {app.__version__}"


def test_unknown_option_exits_with_code_two_and_writes_stderr(
    capsys: pytest.CaptureFixture[str],
) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--nao-existe"])

    assert excinfo.value.code == 2
    captured = capsys.readouterr()
    assert captured.out == ""
    assert "usage:" in captured.err
    assert "--nao-existe" in captured.err


def test_runs_with_defaults_and_returns_zero(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.delenv("APP_LOG_LEVEL", raising=False)

    assert main([]) == 0
    assert logging.getLogger().level == logging.INFO

    captured = capsys.readouterr()
    assert captured.out == ""
    assert " INFO " in captured.err
    assert "INFO" in captured.err


def test_debug_level_from_environment_emits_debug_records(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv("APP_LOG_LEVEL", "DEBUG")

    assert main([]) == 0
    assert logging.getLogger().level == logging.DEBUG

    err = capsys.readouterr().err
    assert " DEBUG " in err
    assert "app.cli" in err


def test_invalid_level_logs_warning_but_keeps_exit_code(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv("APP_LOG_LEVEL", "invalido")

    assert main([]) == 0
    assert logging.getLogger().level == logging.INFO

    err = capsys.readouterr().err
    assert " WARNING " in err
    assert "invalido" in err
    assert "APP_LOG_LEVEL" in err


def test_parser_exposes_program_name_and_description() -> None:
    parser = build_parser()

    assert parser.prog == "app"
    assert parser.description is not None
    assert "APP_LOG_LEVEL" in parser.description
