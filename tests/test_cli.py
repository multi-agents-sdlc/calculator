"""Testes da CLI: parsing de argumentos, códigos de saída e logging."""

from __future__ import annotations

import logging

import pytest

from calculator import cli
from calculator.core import CalculationError, add, divide, multiply, subtract
from calculator.logging_config import LOGGER_NAME, configure_logging, level_for_verbosity


def test_no_arguments_prints_help_and_exits_zero(capsys: pytest.CaptureFixture[str]) -> None:
    assert cli.main([]) == 0

    captured = capsys.readouterr()
    assert "usage: calculator" in captured.out.lower()
    assert cli.DESCRIPTION in captured.out
    for command in cli.OPERATIONS:
        assert command in captured.out
    assert captured.err == ""


def test_invalid_option_fails_without_traceback(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        cli.main(["--opcao-invalida"])

    assert excinfo.value.code != 0
    captured = capsys.readouterr()
    assert captured.err.strip()
    assert "Traceback" not in captured.err


def test_unknown_command_fails_without_traceback(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        cli.main(["potencia", "2", "3"])

    assert excinfo.value.code != 0
    captured = capsys.readouterr()
    assert "invalid choice" in captured.err
    assert "Traceback" not in captured.err


def test_invalid_operand_fails_without_traceback(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        cli.main(["add", "dois", "3"])

    assert excinfo.value.code != 0
    assert "invalid float value" in capsys.readouterr().err


def test_parser_exposes_documented_commands() -> None:
    parser = cli.build_parser()
    args = parser.parse_args(["add", "1", "2"])

    assert args.command == "add"
    assert (args.left, args.right) == (1.0, 2.0)
    assert args.verbose == 0


@pytest.mark.parametrize(
    ("argv", "expected"),
    [
        (["add", "2", "3"], "5.0"),
        (["subtract", "2", "3"], "-1.0"),
        (["multiply", "2", "3"], "6.0"),
        (["divide", "6", "3"], "2.0"),
    ],
)
def test_operations_print_result_on_stdout(
    capsys: pytest.CaptureFixture[str], argv: list[str], expected: str
) -> None:
    assert cli.main(argv) == 0

    captured = capsys.readouterr()
    assert captured.out.strip() == expected
    assert captured.err == ""


def test_domain_error_is_reported_on_stderr(capsys: pytest.CaptureFixture[str]) -> None:
    assert cli.main(["divide", "1", "0"]) == 1

    captured = capsys.readouterr()
    assert captured.out == ""
    assert "divisão por zero" in captured.err
    assert "Traceback" not in captured.err


@pytest.mark.parametrize(
    ("verbosity", "expected"),
    [
        (0, logging.WARNING),
        (1, logging.INFO),
        (2, logging.DEBUG),
        (5, logging.DEBUG),
    ],
)
def test_level_for_verbosity(verbosity: int, expected: int) -> None:
    assert level_for_verbosity(verbosity) == expected


def test_verbose_flag_keeps_diagnostics_out_of_stdout(capsys: pytest.CaptureFixture[str]) -> None:
    assert cli.main(["-vv", "add", "1", "2"]) == 0

    captured = capsys.readouterr()
    assert captured.out.strip() == "3.0"
    assert "DEBUG" in captured.err
    assert LOGGER_NAME in captured.err


def test_verbosity_configures_package_logger_level() -> None:
    configure_logging(2)
    assert logging.getLogger("calculator.cli").isEnabledFor(logging.DEBUG)
    assert logging.getLogger("calculator.core").isEnabledFor(logging.DEBUG)

    configure_logging(0)
    assert not logging.getLogger("calculator.cli").isEnabledFor(logging.INFO)


def test_operations_follow_domain_rules() -> None:
    assert add(1, 2) == 3
    assert subtract(1, 2) == -1
    assert multiply(2, 3) == 6
    assert divide(6, 3) == 2
    with pytest.raises(CalculationError):
        divide(1, 0)
