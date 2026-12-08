"""Testes base do ponto de entrada e do parsing de argumentos."""

from __future__ import annotations

import logging

import pytest

from calculator import __version__
from calculator.cli import LOGGER, build_parser, main, parse_operands, run


def test_version_flag_prints_version_and_exits_zero(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--version"])

    assert excinfo.value.code == 0
    captured = capsys.readouterr()
    assert __version__ in captured.out


def test_short_version_flag_is_supported(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["-V"])

    assert excinfo.value.code == 0
    assert __version__ in capsys.readouterr().out


def test_no_arguments_prints_help_and_exits_zero(capsys: pytest.CaptureFixture[str]) -> None:
    assert main([]) == 0

    captured = capsys.readouterr()
    assert "usage: calculator" in captured.out
    assert "Aplicação de consola" in captured.out
    assert "--verbose" in captured.out
    assert "--version" in captured.out
    assert captured.err == ""


def test_unknown_option_exits_non_zero_with_stderr_message(
    capsys: pytest.CaptureFixture[str],
) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--does-not-exist"])

    assert excinfo.value.code != 0
    captured = capsys.readouterr()
    assert captured.out == ""
    assert "unrecognized arguments" in captured.err
    assert "Traceback" not in captured.err


def test_invalid_operand_reports_error_without_traceback(
    capsys: pytest.CaptureFixture[str],
) -> None:
    assert main(["abc"]) == 2

    captured = capsys.readouterr()
    assert captured.out == ""
    assert "operando inválido" in captured.err
    assert "Traceback" not in captured.err


def test_sums_operands_on_stdout(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["2", "3"]) == 0

    captured = capsys.readouterr()
    assert captured.out.strip() == "5"
    assert captured.err == ""


def test_verbose_writes_diagnostics_to_stderr_only(
    capsys: pytest.CaptureFixture[str],
) -> None:
    assert main(["-v", "1", "2"]) == 0

    captured = capsys.readouterr()
    assert captured.out.strip() == "3"
    assert "DEBUG calculator:" in captured.err
    assert "DEBUG" not in captured.out
    assert LOGGER.level == logging.DEBUG


def test_without_verbose_no_diagnostics_are_emitted(
    capsys: pytest.CaptureFixture[str],
) -> None:
    assert main(["1", "2"]) == 0

    captured = capsys.readouterr()
    assert captured.err == ""
    assert LOGGER.level == logging.WARNING


def test_parser_exposes_documented_contract() -> None:
    parser = build_parser()
    args = parser.parse_args(["--verbose", "4", "5"])

    assert parser.prog == "calculator"
    assert args.verbose is True
    assert args.operand == ["4", "5"]


def test_parse_operands_accepts_integers() -> None:
    assert parse_operands(["10", "-3"]) == [10, -3]


def test_parse_operands_rejects_non_integers() -> None:
    with pytest.raises(ValueError, match="operando inválido"):
        parse_operands(["1", "x"])


def test_run_exposes_process_exit_code(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("sys.argv", ["calculator", "--version"])

    with pytest.raises(SystemExit) as excinfo:
        run()

    assert excinfo.value.code == 0
