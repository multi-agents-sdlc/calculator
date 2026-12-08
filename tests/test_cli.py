"""Testes do ponto de entrada de consola e do parsing de argumentos."""

from __future__ import annotations

import logging
import runpy
import tomllib
from importlib import import_module
from pathlib import Path

import pytest

from calculator import __version__
from calculator.cli import LOGGER_NAME, PROG, build_parser, main, resolve_log_level

REPO_ROOT = Path(__file__).resolve().parents[1]
PYPROJECT_PATH = REPO_ROOT / "pyproject.toml"


def load_pyproject() -> dict:
    with PYPROJECT_PATH.open("rb") as handle:
        return tomllib.load(handle)


@pytest.fixture(autouse=True)
def restore_logging():
    """Repoe handlers, nivel e propagacao do logger da aplicacao em cada teste."""
    app_logger = logging.getLogger(LOGGER_NAME)
    saved_handlers = app_logger.handlers[:]
    saved_level = app_logger.level
    saved_propagate = app_logger.propagate
    yield
    app_logger.handlers[:] = saved_handlers
    app_logger.setLevel(saved_level)
    app_logger.propagate = saved_propagate


def test_console_script_points_to_importable_main() -> None:
    script = load_pyproject()["project"]["scripts"]["calculator"]
    module_path, _, attribute = script.partition(":")

    module = import_module(module_path)

    assert attribute == "main"
    assert getattr(module, attribute) is main


def test_package_version_matches_pyproject() -> None:
    assert __version__ == load_pyproject()["project"]["version"]


def test_main_module_is_runnable(monkeypatch, capsys) -> None:
    monkeypatch.setattr("sys.argv", ["calculator"])

    with pytest.raises(SystemExit) as excinfo:
        runpy.run_module("calculator", run_name="__main__", alter_sys=False)

    assert excinfo.value.code == 0
    assert "usage:" in capsys.readouterr().out


def test_no_arguments_prints_help_and_succeeds(capsys) -> None:
    exit_code = main([])

    captured = capsys.readouterr()

    assert exit_code == 0
    assert "usage:" in captured.out
    assert PROG in captured.out
    assert "--verbose" in captured.out
    assert "--version" in captured.out
    assert captured.err == ""


@pytest.mark.parametrize(
    ("argv", "expected"),
    [
        ([], 0),
        (["-v"], 1),
        (["-vv"], 2),
        (["--verbose", "--verbose"], 2),
        (["-vvv"], 3),
    ],
)
def test_verbosity_flag_is_counted(argv: list[str], expected: int) -> None:
    assert build_parser().parse_args(argv).verbose == expected


@pytest.mark.parametrize(
    ("verbosity", "expected"),
    [(0, logging.WARNING), (1, logging.INFO), (2, logging.DEBUG), (5, logging.DEBUG)],
)
def test_resolve_log_level(verbosity: int, expected: int) -> None:
    assert resolve_log_level(verbosity) == expected


def test_invalid_argument_reports_error_on_stderr(capsys) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--nao-existe"])

    captured = capsys.readouterr()

    assert excinfo.value.code != 0
    assert "error" in captured.err.lower()
    assert "--nao-existe" in captured.err
    assert "Traceback" not in captured.err
    assert captured.out == ""


def test_verbose_logging_goes_to_stderr_not_stdout(capsys) -> None:
    exit_code = main(["-vv"])

    captured = capsys.readouterr()

    assert exit_code == 0
    assert "usage:" in captured.out
    assert "INFO" in captured.err
    assert "DEBUG" in captured.err
    assert "INFO" not in captured.out
    assert "DEBUG" not in captured.out


def test_default_verbosity_keeps_stderr_quiet(capsys) -> None:
    exit_code = main([])

    captured = capsys.readouterr()

    assert exit_code == 0
    assert captured.err == ""
