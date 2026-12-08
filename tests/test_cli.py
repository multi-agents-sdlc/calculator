"""Testes do ponto de entrada CLI (``app.cli``).

Os testes correm sem acesso à rede e sem escrever fora de diretórios
temporários: a invocação em subprocesso injeta ``PYTHONPATH=src`` para ser
determinística mesmo quando o pacote não está instalado no ambiente de teste.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
from importlib import metadata
from pathlib import Path

import pytest

from app.cli import (
    DESCRIPTION,
    DISTRIBUTION_NAME,
    EXIT_OK,
    EXIT_USAGE_ERROR,
    PROG,
    get_version,
    main,
)

REPO_ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = REPO_ROOT / "src"


def _installed_version() -> str:
    """Versão declarada nos metadados da distribuição instalada."""
    try:
        return metadata.version(DISTRIBUTION_NAME)
    except metadata.PackageNotFoundError:  # pragma: no cover - depende do ambiente
        pytest.skip(
            f"distribuição {DISTRIBUTION_NAME!r} não instalada; "
            "execute `pip install -e .` antes dos testes"
        )


def _subprocess_env() -> dict[str, str]:
    env = os.environ.copy()
    env.pop("APP_LOG_LEVEL", None)
    env["PYTHONPATH"] = os.pathsep.join(
        part for part in (str(SRC_DIR), env.get("PYTHONPATH", "")) if part
    )
    return env


def _run_module(*args: str, env_overrides: dict[str, str] | None = None) -> subprocess.CompletedProcess[str]:
    env = _subprocess_env()
    if env_overrides:
        env.update(env_overrides)
    return subprocess.run(
        [sys.executable, "-m", "app", *args],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        env=env,
        timeout=60,
    )


def _run_console_script(script: str, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [script, *args],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        env=_subprocess_env(),
        timeout=60,
    )


# --------------------------------------------------------------------------- #
# main() chamada diretamente (in-process)
# --------------------------------------------------------------------------- #


def test_main_help_returns_zero_and_lists_options(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["--help"]) == EXIT_OK

    captured = capsys.readouterr()
    assert captured.err == ""
    assert "usage" in captured.out.lower()
    assert "--help" in captured.out
    assert "--version" in captured.out
    assert "Aplicação de consola" in captured.out
    assert DESCRIPTION.split(".")[0] in " ".join(captured.out.split())


def test_main_version_prints_package_metadata_version(capsys: pytest.CaptureFixture[str]) -> None:
    expected = _installed_version()

    assert main(["--version"]) == EXIT_OK

    captured = capsys.readouterr()
    assert captured.out.strip() == expected
    assert captured.err == ""
    assert get_version() == expected


def test_main_unknown_option_returns_usage_error(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["--does-not-exist"]) == EXIT_USAGE_ERROR

    captured = capsys.readouterr()
    assert captured.out == ""
    assert "usage" in captured.err.lower()
    assert "--does-not-exist" in captured.err


def test_main_missing_option_value_returns_usage_error(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["--log-level"]) == EXIT_USAGE_ERROR
    assert "usage" in capsys.readouterr().err.lower()


@pytest.mark.parametrize(
    "argv",
    [
        [],
        ["--help"],
        ["--version"],
        ["--nope"],
        ["--log-level", "DEBUG"],
        ["-l", "warning"],
    ],
)
def test_main_returns_int_without_raising_system_exit(
    argv: list[str],
    isolated_logging: None,
) -> None:
    """``main`` devolve sempre ``int`` e não propaga ``SystemExit``."""
    code = main(argv)

    assert isinstance(code, int)
    assert not isinstance(code, bool)


def test_main_success_configures_logging_from_env(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
    isolated_logging: None,
) -> None:
    monkeypatch.setenv("APP_LOG_LEVEL", "DEBUG")

    assert main([]) == EXIT_OK

    captured = capsys.readouterr()
    assert captured.out == ""
    assert "[DEBUG]" in captured.err
    assert "app.cli" in captured.err


def test_main_invalid_env_log_level_warns_and_continues(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
    isolated_logging: None,
) -> None:
    monkeypatch.setenv("APP_LOG_LEVEL", "LOUD")

    assert main([]) == EXIT_OK

    captured = capsys.readouterr()
    assert "[WARNING]" in captured.err
    assert "APP_LOG_LEVEL" in captured.err
    assert "LOUD" in captured.err
    assert "INFO" in captured.err


def test_parser_uses_expected_prog_name() -> None:
    from app.cli import build_parser

    parser = build_parser()
    assert parser.prog == PROG


# --------------------------------------------------------------------------- #
# Invocação real: python -m app e comando de consola
# --------------------------------------------------------------------------- #


def test_python_dash_m_help_exits_zero() -> None:
    result = _run_module("--help")

    assert result.returncode == EXIT_OK
    assert "usage" in result.stdout.lower()
    assert "--version" in result.stdout
    assert result.stderr == ""


def test_python_dash_m_version_matches_package_metadata() -> None:
    expected = _installed_version()

    result = _run_module("--version")

    assert result.returncode == EXIT_OK
    assert result.stdout.strip() == expected
    assert result.stderr == ""


def test_python_dash_m_unknown_option_exits_two_with_stderr() -> None:
    result = _run_module("--does-not-exist")

    assert result.returncode == EXIT_USAGE_ERROR
    assert result.stdout == ""
    assert "usage" in result.stderr.lower()
    assert "--does-not-exist" in result.stderr


def test_python_dash_m_respects_valid_log_level_env() -> None:
    result = _run_module(env_overrides={"APP_LOG_LEVEL": "DEBUG"})

    assert result.returncode == EXIT_OK
    assert "[DEBUG]" in result.stderr
    assert "app.cli" in result.stderr


def test_python_dash_m_invalid_log_level_env_warns_without_failing() -> None:
    result = _run_module(env_overrides={"APP_LOG_LEVEL": "not-a-level"})

    assert result.returncode == EXIT_OK
    assert "[WARNING]" in result.stderr
    assert "not-a-level" in result.stderr


def test_console_script_matches_module_invocation() -> None:
    script = shutil.which(PROG)
    if script is None:  # pragma: no cover - depende do ambiente
        pytest.skip("comando de consola 'app' não está no PATH; execute `pip install -e .`")

    module_version = _run_module("--version")
    script_version = _run_console_script(script, "--version")

    assert script_version.returncode == module_version.returncode == EXIT_OK
    assert script_version.stdout == module_version.stdout

    module_help = _run_module("--help")
    script_help = _run_console_script(script, "--help")

    assert script_help.returncode == module_help.returncode == EXIT_OK
    assert script_help.stdout == module_help.stdout


def test_console_script_unknown_option_exits_two() -> None:
    script = shutil.which(PROG)
    if script is None:  # pragma: no cover - depende do ambiente
        pytest.skip("comando de consola 'app' não está no PATH; execute `pip install -e .`")

    result = _run_console_script(script, "--bogus")

    assert result.returncode == EXIT_USAGE_ERROR
    assert result.stdout == ""
    assert "usage" in result.stderr.lower()
