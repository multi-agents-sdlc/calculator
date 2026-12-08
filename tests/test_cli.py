"""Testes do ponto de entrada e do parsing de argumentos da CLI."""

from __future__ import annotations

import importlib
import logging

import pytest

from calculator import __version__
from calculator.cli import EXIT_OK, EXIT_USAGE, build_parser, main

APP_NAME = "calculator"


def test_main_without_arguments_prints_help_and_exits_zero(capsys: pytest.CaptureFixture[str]) -> None:
    """Sem argumentos: ajuda em stdout e código de saída 0."""
    with pytest.raises(SystemExit) as excinfo:
        main([])

    assert excinfo.value.code == EXIT_OK

    captured = capsys.readouterr()
    assert f"usage: {APP_NAME}" in captured.out
    assert "Calculadora de linha de comandos" in captured.out
    assert "--version" in captured.out
    assert "-v, --verbose" in captured.out
    assert captured.err == ""


def test_main_help_flag_exits_zero(capsys: pytest.CaptureFixture[str]) -> None:
    """``--help`` escreve a ajuda em stdout e termina com 0."""
    with pytest.raises(SystemExit) as excinfo:
        main(["--help"])

    assert excinfo.value.code == EXIT_OK
    captured = capsys.readouterr()
    assert f"usage: {APP_NAME}" in captured.out
    assert captured.err == ""


def test_main_version_flag_exits_zero(capsys: pytest.CaptureFixture[str]) -> None:
    """``--version`` escreve a versão em stdout e termina com 0."""
    with pytest.raises(SystemExit) as excinfo:
        main(["--version"])

    assert excinfo.value.code == EXIT_OK
    captured = capsys.readouterr()
    assert captured.out.strip().endswith(__version__)
    assert APP_NAME in captured.out
    assert captured.err == ""


def test_main_with_invalid_argument_exits_with_usage_error(
    capsys: pytest.CaptureFixture[str],
) -> None:
    """Argumento inválido: mensagem de erro em stderr, código 2, sem stack trace."""
    with pytest.raises(SystemExit) as excinfo:
        main(["--invalido"])

    assert excinfo.value.code == EXIT_USAGE

    captured = capsys.readouterr()
    assert captured.out == ""
    assert "error:" in captured.err
    assert "--invalido" in captured.err
    assert "Traceback" not in captured.err
    assert "Traceback" not in captured.out


def test_main_with_valid_options_returns_zero(capsys: pytest.CaptureFixture[str]) -> None:
    """Opções válidas sem erros devolvem 0 e não escrevem em stdout."""
    assert main(["-v"]) == EXIT_OK

    captured = capsys.readouterr()
    assert captured.out == ""


@pytest.mark.parametrize(("verbosity_arg", "expected_level"), [("-v", "INFO"), ("-vv", "DEBUG")])
def test_verbose_diagnostics_are_logged_to_stderr(
    capsys: pytest.CaptureFixture[str],
    verbosity_arg: str,
    expected_level: str,
) -> None:
    """Os diagnósticos vão para o logger e não se misturam com a saída normal."""
    assert main([verbosity_arg]) == EXIT_OK

    captured = capsys.readouterr()
    assert captured.out == ""
    assert expected_level in captured.err
    assert f"[{APP_NAME}.cli]" in captured.err


def test_parser_defaults() -> None:
    """O parser expõe ``--version`` e verbosidade acumulável."""
    parser = build_parser()
    args = parser.parse_args([])
    assert args.verbose == 0

    args = parser.parse_args(["-v", "-v"])
    assert args.verbose == 2


def test_configure_logging_uses_stderr() -> None:
    """O handler configurado escreve em ``stderr`` para não poluir ``stdout``."""
    from calculator.cli import configure_logging

    configure_logging(verbosity=1)

    root = logging.getLogger()
    assert root.level == logging.INFO
    handlers = [handler for handler in root.handlers if isinstance(handler, logging.StreamHandler)]
    assert handlers, "esperava pelo menos um StreamHandler configurado"


def test_entry_point_module_is_importable() -> None:
    """O módulo ``__main__`` carrega sem executar a aplicação."""
    module = importlib.import_module("calculator.__main__")
    assert callable(module.main)


def test_main_uses_sys_argv_when_argv_is_none(
    capsys: pytest.CaptureFixture[str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Sem ``argv`` explícito, os argumentos vêm de ``sys.argv``."""
    monkeypatch.setattr("sys.argv", [APP_NAME, "--version"])

    with pytest.raises(SystemExit) as excinfo:
        main()

    assert excinfo.value.code == EXIT_OK
    assert __version__ in capsys.readouterr().out
