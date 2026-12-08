"""Testes do ponto de entrada CLI (execução em processo)."""

from __future__ import annotations

import logging

import pytest

import app as app_package
from app.cli import DESCRIPTION, build_parser, main
from app.config import ENV_LOG_LEVEL
from app.logging_setup import is_app_handler


def test_help_describes_app_and_options(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--help"])

    assert excinfo.value.code == 0
    out = capsys.readouterr().out
    # normaliza quebras de linha introduzidas pelo wrapping do argparse
    normalized = " ".join(out.split())
    assert "usage" in normalized.lower()
    assert DESCRIPTION.split(",")[0] in normalized
    assert "--version" in normalized
    assert "--name" in normalized


def test_version_prints_package_version(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--version"])

    assert excinfo.value.code == 0
    assert app_package.__version__ in capsys.readouterr().out


def test_unknown_option_exits_with_code_two(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--opcao-desconhecida"])

    assert excinfo.value.code == 2
    captured = capsys.readouterr()
    assert captured.out == ""
    assert "usage" in captured.err.lower()


def test_parser_rejects_unknown_options() -> None:
    parser = build_parser()

    with pytest.raises(SystemExit) as excinfo:
        parser.parse_args(["--nope"])

    assert excinfo.value.code == 2


def test_default_run_logs_info_and_returns_zero(
    capsys: pytest.CaptureFixture[str],
) -> None:
    exit_code = main([])

    captured = capsys.readouterr()
    assert exit_code == 0
    assert "INFO" in captured.err
    assert "DEBUG" not in captured.err
    assert captured.out.strip() == "Olá, mundo!"


def test_debug_env_emits_debug_messages(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "DEBUG")

    exit_code = main(["--name", "equipa"])

    captured = capsys.readouterr()
    assert exit_code == 0
    assert "DEBUG app.cli" in captured.err
    assert "DEBUG" not in captured.out
    assert captured.out.strip() == "Olá, equipa!"


def test_invalid_env_warns_and_keeps_expected_exit_code(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "invalido")

    exit_code = main([])

    captured = capsys.readouterr()
    assert exit_code == 0
    assert "WARNING" in captured.err
    assert "invalido" in captured.err
    assert "a usar INFO" in captured.err
    assert "DEBUG" not in captured.err
    assert captured.out.strip() == "Olá, mundo!"


def test_logging_is_configured_once_per_run(
    capsys: pytest.CaptureFixture[str],
) -> None:
    main([])
    main([])

    app_handlers = [h for h in logging.getLogger().handlers if is_app_handler(h)]
    assert len(app_handlers) == 1
    assert capsys.readouterr().err.count("Aplicação iniciada") == 2
