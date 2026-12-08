"""Testes base do ponto de entrada da aplicação de consola."""

from __future__ import annotations

import inspect
import logging
import sys
import typing

import pytest

from calculator import __version__
from calculator.__main__ import (
    DESCRIPTION,
    LOGGER_NAME,
    PROG,
    build_parser,
    configure_logging,
    main,
    resolve_log_level,
)


@pytest.fixture
def wide_terminal(monkeypatch: pytest.MonkeyPatch) -> None:
    """Garante largura estável na formatação da ajuda do ``argparse``."""
    monkeypatch.setenv("COLUMNS", "100")


def test_main_signature_matches_public_contract() -> None:
    signature = inspect.signature(main)
    hints = typing.get_type_hints(main)

    assert list(signature.parameters) == ["argv"]
    assert str(signature.parameters["argv"].annotation) == "list[str] | None"
    assert hints["argv"] == list[str] | None
    assert signature.parameters["argv"].default is None
    assert hints["return"] is int


def test_build_parser_exposes_argument_contract() -> None:
    parser = build_parser()

    assert parser.prog == PROG
    assert parser.description == DESCRIPTION

    option_strings = {option for action in parser._actions for option in action.option_strings}
    assert {"-h", "--help", "--version", "-v", "--verbose", "-q", "--quiet"} <= option_strings


def test_main_without_arguments_prints_help_and_succeeds(
    capsys: pytest.CaptureFixture[str], wide_terminal: None
) -> None:
    exit_code = main([])

    captured = capsys.readouterr()
    assert exit_code == 0
    assert f"usage: {PROG}" in captured.out
    assert "Aplicação de consola Calculator" in captured.out
    assert "ponto de entrada sem lógica de negócio" in captured.out
    assert "--version" in captured.out
    assert "--verbose" in captured.out
    assert captured.err == ""


def test_main_with_help_flag_prints_help_and_succeeds(
    capsys: pytest.CaptureFixture[str], wide_terminal: None
) -> None:
    exit_code = main(["--help"])

    captured = capsys.readouterr()
    assert exit_code == 0
    assert f"usage: {PROG}" in captured.out
    assert captured.err == ""


def test_main_with_version_flag_prints_version(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = main(["--version"])

    captured = capsys.readouterr()
    assert exit_code == 0
    assert captured.out.strip() == f"{PROG} {__version__}"
    assert __version__ == "0.1.0"
    assert captured.err == ""


def test_main_with_unknown_argument_reports_usage_error(
    capsys: pytest.CaptureFixture[str], wide_terminal: None
) -> None:
    exit_code = main(["--does-not-exist"])

    captured = capsys.readouterr()
    assert exit_code == 2
    assert captured.out == ""
    assert f"usage: {PROG}" in captured.err
    assert "unrecognized arguments: --does-not-exist" in captured.err
    assert "Traceback" not in captured.err


def test_main_with_unknown_positional_reports_usage_error(
    capsys: pytest.CaptureFixture[str], wide_terminal: None
) -> None:
    exit_code = main(["valor-inesperado"])

    captured = capsys.readouterr()
    assert exit_code == 2
    assert "unrecognized arguments: valor-inesperado" in captured.err
    assert "Traceback" not in captured.err


def test_main_uses_sys_argv_when_argv_is_none(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setattr(sys, "argv", [PROG, "--version"])

    assert main() == 0
    assert capsys.readouterr().out.strip() == f"{PROG} {__version__}"


def test_main_with_verbose_writes_diagnostics_to_logger_only(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = main(["--verbose"])

    captured = capsys.readouterr()
    assert exit_code == 0
    assert captured.out == ""
    assert f"INFO {LOGGER_NAME}:" in captured.err
    assert "aplicação iniciada" in captured.err


def test_main_with_double_verbose_enables_debug_diagnostics(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = main(["-vv"])

    captured = capsys.readouterr()
    assert exit_code == 0
    assert captured.out == ""
    assert f"DEBUG {LOGGER_NAME}:" in captured.err
    assert "argumentos analisados" in captured.err


def test_main_without_verbosity_keeps_diagnostics_quiet(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = main([])

    captured = capsys.readouterr()
    assert exit_code == 0
    # A ajuda vai para stdout; nenhum diagnóstico deve poluir a saída normal.
    assert captured.err == ""


def test_main_with_quiet_suppresses_diagnostics(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = main(["--quiet", "--verbose"])

    captured = capsys.readouterr()
    assert exit_code == 0
    assert captured.out == ""
    assert captured.err == ""


@pytest.mark.parametrize(
    ("verbosity", "quiet", "expected"),
    [
        (0, False, logging.WARNING),
        (1, False, logging.INFO),
        (2, False, logging.DEBUG),
        (5, False, logging.DEBUG),
        (1, True, logging.ERROR),
    ],
)
def test_resolve_log_level(verbosity: int, quiet: bool, expected: int) -> None:
    assert resolve_log_level(verbosity, quiet) == expected


def test_configure_logging_is_idempotent() -> None:
    configure_logging(verbosity=1)
    logger = configure_logging(verbosity=2)

    assert logger.name == LOGGER_NAME
    assert logger.level == logging.DEBUG
    assert len(logger.handlers) == 1
    assert logger.propagate is False
