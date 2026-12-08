"""Testes da configuração de logging (``app.logging_config``)."""

from __future__ import annotations

import io
import logging
import re

import pytest

from app.logging_config import (
    APP_LOGGER_NAME,
    DEFAULT_LOG_LEVEL,
    LOG_LEVEL_ENV_VAR,
    configure_logging,
    resolve_log_level,
)

TIMESTAMP_RE = re.compile(r"\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}")


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("DEBUG", logging.DEBUG),
        ("debug", logging.DEBUG),
        (" INFO ", logging.INFO),
        ("Warning", logging.WARNING),
        ("WARN", logging.WARNING),
        ("error", logging.ERROR),
        ("CRITICAL", logging.CRITICAL),
        ("FATAL", logging.CRITICAL),
        ("10", logging.DEBUG),
        ("50", logging.CRITICAL),
    ],
)
def test_resolve_log_level_accepts_valid_values(raw: str, expected: int) -> None:
    level, invalid = resolve_log_level(environ={LOG_LEVEL_ENV_VAR: raw})

    assert level == expected
    assert invalid is None


@pytest.mark.parametrize("raw", ["LOUD", "verbose", "-1", "99", "debug;", "10.5", "INFOS"])
def test_resolve_log_level_falls_back_to_info_on_invalid_values(raw: str) -> None:
    level, invalid = resolve_log_level(environ={LOG_LEVEL_ENV_VAR: raw})

    assert level == DEFAULT_LOG_LEVEL == logging.INFO
    assert invalid == raw


def test_resolve_log_level_defaults_when_env_is_unset() -> None:
    assert resolve_log_level(environ={}) == (DEFAULT_LOG_LEVEL, None)


def test_resolve_log_level_defaults_when_env_is_blank() -> None:
    assert resolve_log_level(environ={LOG_LEVEL_ENV_VAR: "   "}) == (DEFAULT_LOG_LEVEL, None)


def test_resolve_log_level_explicit_value_overrides_environment() -> None:
    level, invalid = resolve_log_level("DEBUG", environ={LOG_LEVEL_ENV_VAR: "ERROR"})

    assert level == logging.DEBUG
    assert invalid is None


def test_resolve_log_level_accepts_numeric_arguments() -> None:
    assert resolve_log_level(logging.WARNING, environ={}) == (logging.WARNING, None)
    assert resolve_log_level(999, environ={}) == (DEFAULT_LOG_LEVEL, "999")


def test_configure_logging_applies_debug_level_and_formats_output(isolated_logging: None) -> None:
    stream = io.StringIO()

    logger = configure_logging(environ={LOG_LEVEL_ENV_VAR: "DEBUG"}, stream=stream)
    logging.getLogger(f"{APP_LOGGER_NAME}.unit").debug("mensagem de debug")

    output = stream.getvalue()
    assert logger.name == APP_LOGGER_NAME
    assert logging.getLogger().level == logging.DEBUG
    assert "mensagem de debug" in output
    assert "[DEBUG]" in output
    assert f"{APP_LOGGER_NAME}.unit" in output
    assert TIMESTAMP_RE.search(output) is not None


def test_configure_logging_warns_and_falls_back_on_invalid_value(isolated_logging: None) -> None:
    stream = io.StringIO()

    configure_logging(environ={LOG_LEVEL_ENV_VAR: "LOUD"}, stream=stream)

    output = stream.getvalue()
    assert logging.getLogger().level == DEFAULT_LOG_LEVEL
    assert "[WARNING]" in output
    assert "LOUD" in output
    assert LOG_LEVEL_ENV_VAR in output
    assert "INFO" in output
    assert TIMESTAMP_RE.search(output) is not None


def test_configure_logging_does_not_duplicate_handlers(isolated_logging: None) -> None:
    first = configure_logging(environ={}, stream=io.StringIO())
    handlers_first = [
        handler
        for handler in logging.getLogger().handlers
        if getattr(handler, "_app_console_handler", False)
    ]

    second = configure_logging(environ={}, stream=io.StringIO())
    handlers_second = [
        handler
        for handler in logging.getLogger().handlers
        if getattr(handler, "_app_console_handler", False)
    ]

    assert first is second
    assert len(handlers_first) == 1
    assert len(handlers_second) == 1
    assert handlers_first[0] is handlers_second[0]


def test_configure_logging_writes_to_stderr_by_default(
    isolated_logging: None,
    capsys: pytest.CaptureFixture[str],
) -> None:
    configure_logging(environ={LOG_LEVEL_ENV_VAR: "INFO"})
    logging.getLogger(APP_LOGGER_NAME).info("olá stderr")

    captured = capsys.readouterr()
    assert "olá stderr" in captured.err
    assert captured.out == ""
