"""Testes do ponto de entrada CLI, parsing de argumentos e codigos de saida."""

from __future__ import annotations

import argparse

import pytest

from calculator import APP_NAME, __version__, cli


def test_main_without_arguments_prints_help_and_exits_zero(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = cli.main([])
    captured = capsys.readouterr()

    assert exit_code == cli.EXIT_OK == 0
    assert cli.APP_DESCRIPTION in captured.out
    assert "--verbose" in captured.out
    assert "--version" in captured.out
    # Nada e escrito em stderr quando nao ha diagnostico.
    assert captured.err == ""


def test_help_flag_prints_help_and_exits_zero(capsys: pytest.CaptureFixture[str]) -> None:
    exit_code = cli.main(["--help"])
    captured = capsys.readouterr()

    assert exit_code == cli.EXIT_OK
    assert cli.APP_DESCRIPTION in captured.out
    assert "comando" in captured.out


def test_version_flag_prints_version_and_exits_zero(capsys: pytest.CaptureFixture[str]) -> None:
    exit_code = cli.main(["--version"])
    captured = capsys.readouterr()

    assert exit_code == cli.EXIT_OK
    assert f"{APP_NAME} {__version__}" in captured.out


def test_invalid_argument_reports_error_on_stderr_without_traceback(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = cli.main(["--opcao-inexistente"])
    captured = capsys.readouterr()

    assert exit_code == cli.EXIT_USAGE_ERROR
    assert exit_code != 0
    assert captured.err.strip() != ""
    assert "error:" in captured.err or "erro:" in captured.err
    assert "Traceback" not in captured.err
    assert captured.out == ""


def test_info_command_writes_functional_output_to_stdout(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = cli.main(["info"])
    captured = capsys.readouterr()

    assert exit_code == cli.EXIT_OK
    assert APP_NAME in captured.out
    assert __version__ in captured.out


def test_without_verbose_only_info_level_reaches_stderr(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = cli.main(["info"])
    captured = capsys.readouterr()

    assert exit_code == cli.EXIT_OK
    assert "INFO" in captured.err
    assert "DEBUG" not in captured.err
    # stdout mantem-se reservado ao output funcional.
    assert "INFO" not in captured.out
    assert "DEBUG" not in captured.out


def test_verbose_enables_debug_messages_on_stderr(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = cli.main(["--verbose", "info"])
    captured = capsys.readouterr()

    assert exit_code == cli.EXIT_OK
    assert "DEBUG" in captured.err
    assert "INFO" in captured.err
    # Logs nunca aparecem no stdout.
    assert "DEBUG" not in captured.out
    assert "INFO" not in captured.out


def test_unexpected_exception_is_logged_and_returns_one(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    def _boom(_args: argparse.Namespace) -> int:
        raise RuntimeError("falha simulada")

    monkeypatch.setattr(cli, "run", _boom)

    exit_code = cli.main(["info"])
    captured = capsys.readouterr()

    assert exit_code == cli.EXIT_UNEXPECTED_ERROR == 1
    assert "ERROR" in captured.err
    assert "falha simulada" in captured.err
    assert "Traceback" not in captured.err
    assert "Traceback" not in captured.out


def test_unexpected_exception_hides_traceback_even_when_verbose(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    def _boom(_args: argparse.Namespace) -> int:
        raise ValueError("falha simulada")

    monkeypatch.setattr(cli, "run", _boom)

    exit_code = cli.main(["--verbose", "info"])
    captured = capsys.readouterr()

    assert exit_code == cli.EXIT_UNEXPECTED_ERROR
    assert "ERROR" in captured.err
    assert "Traceback" not in captured.err


def test_unexpected_exception_debug_traceback_is_opt_in(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    def _boom(_args: argparse.Namespace) -> int:
        raise ValueError("falha simulada")

    monkeypatch.setattr(cli, "run", _boom)
    monkeypatch.setenv(cli.DEBUG_TRACEBACK_ENV_VAR, "1")

    exit_code = cli.main(["info"])
    captured = capsys.readouterr()

    assert exit_code == cli.EXIT_UNEXPECTED_ERROR
    assert "Traceback" in captured.err
    assert "Traceback" not in captured.out


def test_console_entry_exits_with_main_code(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(cli, "main", lambda: cli.EXIT_OK)

    with pytest.raises(SystemExit) as exc_info:
        cli.console_entry()

    assert exc_info.value.code == cli.EXIT_OK


def test_build_parser_defaults_verbose_to_false() -> None:
    args = cli.build_parser().parse_args(["info"])

    assert args.verbose is False
    assert args.command == "info"
    assert args.handler is cli._handle_info
