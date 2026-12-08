"""Tests for the command line transport layer."""

from __future__ import annotations

import io
import sys

import pytest

from calculator.cli import (
    EXIT_INVALID_INPUT,
    format_help,
    format_result,
    main,
    parse_number,
    run_expression,
    run_repl,
)
from calculator.errors import (
    DivisionByZeroError,
    InvalidOperandError,
    UnknownOperationError,
)


class TestParseNumber:
    @pytest.mark.parametrize(
        ("raw", "expected"),
        [
            ("2", 2.0),
            ("  2  ", 2.0),
            ("-3", -3.0),
            ("2.5", 2.5),
            ("2,5", 2.5),
            ("-0,25", -0.25),
            ("1e3", 1000.0),
        ],
    )
    def test_accepts_valid_numbers(self, raw: str, expected: float) -> None:
        assert parse_number(raw) == pytest.approx(expected)

    @pytest.mark.parametrize("raw", ["", "   ", "abc", "1,2,3", "2 2", "nan", "inf"])
    def test_rejects_invalid_numbers(self, raw: str) -> None:
        with pytest.raises(InvalidOperandError) as excinfo:
            parse_number(raw)
        assert excinfo.value.code == "invalid_operand"


class TestFormatResult:
    @pytest.mark.parametrize(
        ("value", "expected"),
        [
            (42, "42"),
            (5.0, "5"),
            (3.5, "3.5"),
            (-0.0, "0"),
            (1 / 3, "0.333333333333"),
            (2.0**0.5, "1.41421356237"),
        ],
    )
    def test_formats_without_noise(self, value: float, expected: str) -> None:
        assert format_result(value) == expected


class TestRunExpression:
    @pytest.mark.parametrize(
        ("expression", "expected"),
        [
            ("add 2 3", "5"),
            ("+ 2 3", "5"),
            ("subtract 10 4", "6"),
            ("multiply 6 7", "42"),
            ("divide 7 2", "3.5"),
            ("square_root 9", "3"),
            ("sqrt 9", "3"),
            ("raiz 2,25", "1.5"),
        ],
    )
    def test_evaluates_supported_expressions(
        self, expression: str, expected: str
    ) -> None:
        assert run_expression(expression) == expected

    def test_rejects_empty_expression(self) -> None:
        with pytest.raises(InvalidOperandError):
            run_expression("   ")

    def test_rejects_unknown_operation(self) -> None:
        with pytest.raises(UnknownOperationError):
            run_expression("modulo 4 2")

    def test_rejects_missing_operand(self) -> None:
        with pytest.raises(InvalidOperandError):
            run_expression("add 2")

    def test_rejects_extra_operand(self) -> None:
        with pytest.raises(InvalidOperandError):
            run_expression("sqrt 4 9")

    def test_rejects_non_numeric_operand(self) -> None:
        with pytest.raises(InvalidOperandError):
            run_expression("add dois 3")


class TestMain:
    def test_one_shot_expression(self, capsys: pytest.CaptureFixture[str]) -> None:
        assert main(["add", "2", "3"]) == 0
        captured = capsys.readouterr()
        assert captured.out == "5\n"
        assert captured.err == ""

    def test_operation_flag(self, capsys: pytest.CaptureFixture[str]) -> None:
        assert main(["-o", "divide", "7", "2"]) == 0
        assert capsys.readouterr().out == "3.5\n"

    def test_square_root_through_operation_flag(
        self, capsys: pytest.CaptureFixture[str]
    ) -> None:
        assert main(["--operation", "square_root", "16"]) == 0
        assert capsys.readouterr().out == "4\n"

    def test_list_operations(self, capsys: pytest.CaptureFixture[str]) -> None:
        assert main(["--list-operations"]) == 0
        out = capsys.readouterr().out
        for name in ("add", "subtract", "multiply", "divide", "square_root"):
            assert name in out

    def test_division_by_zero_is_an_error(
        self, capsys: pytest.CaptureFixture[str]
    ) -> None:
        assert main(["divide", "1", "0"]) == EXIT_INVALID_INPUT
        captured = capsys.readouterr()
        assert captured.out == ""
        assert "division_by_zero" in captured.err

    def test_negative_square_root_is_an_error(
        self, capsys: pytest.CaptureFixture[str]
    ) -> None:
        assert main(["square_root", "-4"]) == EXIT_INVALID_INPUT
        assert "negative_square_root" in capsys.readouterr().err

    def test_missing_operand_is_an_error(
        self, capsys: pytest.CaptureFixture[str]
    ) -> None:
        assert main(["add", "2"]) == EXIT_INVALID_INPUT
        assert "invalid_operand" in capsys.readouterr().err

    def test_invalid_number_is_an_error(
        self, capsys: pytest.CaptureFixture[str]
    ) -> None:
        assert main(["add", "dois", "3"]) == EXIT_INVALID_INPUT
        assert "invalid_operand" in capsys.readouterr().err

    def test_no_arguments_starts_the_repl(
        self, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
    ) -> None:
        monkeypatch.setattr(sys, "stdin", io.StringIO("add 1 1\nquit\n"))
        assert main([]) == 0
        assert "2" in capsys.readouterr().out


class TestRepl:
    def test_computes_until_quit(self) -> None:
        stdin = io.StringIO("add 2 3\nsqrt 16\ndivide 7 2\nquit\n")
        stdout, stderr = io.StringIO(), io.StringIO()

        assert run_repl(stdin, stdout, stderr) == 0

        out_lines = [
            line
            for line in stdout.getvalue().splitlines()
            if line.startswith("calc>")
        ]
        assert out_lines == ["calc> ", "calc> ", "calc> "]
        for expected in ("5", "4", "3.5"):
            assert expected in stdout.getvalue()
        assert stderr.getvalue() == ""

    def test_error_does_not_stop_the_loop(self) -> None:
        stdin = io.StringIO("divide 1 0\nbogus 1 2\nadd 1 1\nexit\n")
        stdout, stderr = io.StringIO(), io.StringIO()

        assert run_repl(stdin, stdout, stderr) == 0

        assert "2" in stdout.getvalue()
        assert "division_by_zero" in stderr.getvalue()
        assert "unknown_operation" in stderr.getvalue()

    def test_help_lists_operations(self) -> None:
        stdin = io.StringIO("help\nquit\n")
        stdout, stderr = io.StringIO(), io.StringIO()

        run_repl(stdin, stdout, stderr)

        out = stdout.getvalue()
        assert "add" in out and "square_root" in out
        assert stderr.getvalue() == ""

    def test_eof_terminates_cleanly(self) -> None:
        stdin = io.StringIO("add 1 1\n")
        stdout, stderr = io.StringIO(), io.StringIO()

        assert run_repl(stdin, stdout, stderr) == 0
        assert "2" in stdout.getvalue()
        assert stderr.getvalue() == ""

    def test_blank_lines_are_ignored(self) -> None:
        stdin = io.StringIO("\n\n   \nmultiply 3 3\nq\n")
        stdout, stderr = io.StringIO(), io.StringIO()

        assert run_repl(stdin, stdout, stderr) == 0
        assert "9" in stdout.getvalue()
        assert stderr.getvalue() == ""


class TestHelpAndErrors:
    def test_help_mentions_every_operation(self) -> None:
        text = format_help()
        for name in ("add", "subtract", "multiply", "divide", "square_root"):
            assert name in text
        assert "quit" in text

    def test_errors_expose_stable_codes(self) -> None:
        assert DivisionByZeroError.code == "division_by_zero"
        assert InvalidOperandError.code == "invalid_operand"
        assert UnknownOperationError.code == "unknown_operation"
