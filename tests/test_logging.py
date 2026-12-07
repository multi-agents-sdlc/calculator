"""Testes da configuração de logging baseada em ambiente."""

from __future__ import annotations

import logging
import re

import pytest

from app.logging_config import (
    ENV_LOG_LEVEL,
    LOGGER_NAME,
    configure_logging,
    parse_log_level,
    resolve_log_level,
)

TIMESTAMP_PREFIX = r"^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2},\d{3} "


def test_env_var_name_is_documented_value() -> None:
    assert ENV_LOG_LEVEL == "APP_LOG_LEVEL"


def test_parse_log_level_accepts_case_insensitive_names() -> None:
    assert parse_log_level("DEBUG") == logging.DEBUG
    assert parse_log_level("debug") == logging.DEBUG
    assert parse_log_level(" warning ") == logging.WARNING


def test_parse_log_level_rejects_unknown_and_empty_values() -> None:
    assert parse_log_level("banana") is None
    assert parse_log_level("") is None
    assert parse_log_level("   ") is None
    assert parse_log_level(None) is None


def test_valid_env_level_is_applied(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "DEBUG")

    level = configure_logging()

    assert level == logging.DEBUG
    logging.getLogger("app.demo").debug("mensagem de debug")
    err = capsys.readouterr().err
    assert "mensagem de debug" in err
    assert re.search(TIMESTAMP_PREFIX + r"DEBUG app\.demo: mensagem de debug", err)


def test_messages_below_level_are_suppressed(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "WARNING")

    level = configure_logging()

    assert level == logging.WARNING
    logger = logging.getLogger("app.demo")
    logger.info("demasiado detalhado")
    logger.warning("visível")
    err = capsys.readouterr().err
    assert "demasiado detalhado" not in err
    assert "visível" in err


def test_default_level_is_info_when_env_missing(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.delenv(ENV_LOG_LEVEL, raising=False)

    level = configure_logging()

    assert level == logging.INFO
    assert capsys.readouterr().err == ""


def test_invalid_env_level_warns_and_falls_back_to_info(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "banana")

    level = configure_logging()

    assert level == logging.INFO
    err = capsys.readouterr().err
    assert "WARNING" in err
    assert ENV_LOG_LEVEL in err
    assert "banana" in err


def test_invalid_level_does_not_interrupt_execution() -> None:
    level, invalid_value = resolve_log_level("tapado")

    assert level == logging.INFO
    assert invalid_value == "tapado"


def test_explicit_level_argument_overrides_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "ERROR")

    assert configure_logging("DEBUG") == logging.DEBUG


def test_logs_go_to_stderr_only(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "DEBUG")

    configure_logging()
    logging.getLogger("app.demo").info("linha de log")

    captured = capsys.readouterr()
    expected = TIMESTAMP_PREFIX + rf"INFO {LOGGER_NAME}\.demo: linha de log"
    assert captured.out == ""
    assert re.search(expected, captured.err)
