"""Testes do ponto de entrada de linha de comandos."""

from __future__ import annotations

import tomllib
from importlib import metadata
from pathlib import Path

import pytest

from app import DISTRIBUTION_NAME, __version__, get_version
from app.cli import DESCRIPTION, PROG, build_parser, main

REPO_ROOT = Path(__file__).resolve().parents[1]
PYPROJECT = tomllib.loads((REPO_ROOT / "pyproject.toml").read_text(encoding="utf-8"))


def test_help_exits_zero_and_lists_options(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        build_parser().parse_args(["--help"])

    assert excinfo.value.code == 0
    captured = capsys.readouterr()
    assert "usage:" in captured.out
    assert "--help" in captured.out
    assert "--version" in captured.out
    assert "Esqueleto" in captured.out
    assert captured.err == ""


def test_help_prints_application_description(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit):
        build_parser().parse_args(["--help"])

    out = " ".join(capsys.readouterr().out.split())
    assert DESCRIPTION in out


def test_version_exits_zero_and_prints_metadata_version(
    capsys: pytest.CaptureFixture[str],
) -> None:
    with pytest.raises(SystemExit) as excinfo:
        build_parser().parse_args(["--version"])

    assert excinfo.value.code == 0
    captured = capsys.readouterr()
    assert captured.out.strip() == f"{PROG} {__version__}"
    assert captured.err == ""


def test_version_matches_pyproject_metadata() -> None:
    try:
        installed = metadata.version(DISTRIBUTION_NAME)
    except metadata.PackageNotFoundError:
        pytest.skip("pacote não instalado; versão vem do fallback")

    assert installed == PYPROJECT["project"]["version"]
    assert get_version() == installed


def test_unknown_option_exits_with_code_two(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--opcao-inexistente"])

    assert excinfo.value.code == 2
    captured = capsys.readouterr()
    assert "usage:" in captured.err
    assert "error:" in captured.err
    assert captured.out == ""


def test_main_without_arguments_returns_zero(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("APP_LOG_LEVEL", raising=False)

    assert main([]) == 0


def test_main_logs_to_stderr_with_logger_name(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.delenv("APP_LOG_LEVEL", raising=False)

    main([])

    err = capsys.readouterr().err
    assert "INFO app.cli" in err
    assert "Aplicação pronta" in err
