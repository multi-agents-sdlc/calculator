"""Tests for the logging configuration driven by ``APP_LOG_LEVEL``."""

import logging
import re

import pytest

from app.config import (
    ALLOWED_LOG_LEVELS,
    DEFAULT_LOG_LEVEL,
    LOG_LEVEL_ENV_VAR,
    configure_logging,
    resolve_log_level,
)

LOG_LINE = re.compile(
    r"^(?P<timestamp>\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}) "
    r"(?P<level>[A-Z]+) (?P<logger>[\w.]+) (?P<message>.*)$",
    re.MULTILINE,
)


def test_env_level_defined_is_used(monkeypatch):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "DEBUG")

    effective = configure_logging()

    assert effective == "DEBUG"
    assert logging.getLogger().level == logging.DEBUG


def test_env_level_is_case_and_whitespace_insensitive(monkeypatch):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "  warning ")

    effective = configure_logging()

    assert effective == "WARNING"
    assert logging.getLogger().level == logging.WARNING


def test_env_level_not_defined_falls_back_to_default(monkeypatch):
    monkeypatch.delenv(LOG_LEVEL_ENV_VAR, raising=False)

    effective = configure_logging()

    assert effective == DEFAULT_LOG_LEVEL
    assert logging.getLogger().level == logging.INFO


def test_blank_env_level_falls_back_without_warning(monkeypatch, capsys):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "   ")

    effective = configure_logging()

    assert effective == DEFAULT_LOG_LEVEL
    assert capsys.readouterr().err == ""


def test_invalid_env_level_falls_back_to_info_and_logs_warning(monkeypatch, capsys):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "CHATTY")

    effective = configure_logging()

    stderr = capsys.readouterr().err
    assert effective == DEFAULT_LOG_LEVEL
    assert logging.getLogger().level == logging.INFO
    assert "WARNING" in stderr
    assert "app.config" in stderr
    assert LOG_LEVEL_ENV_VAR in stderr
    assert "CHATTY" in stderr


def test_resolve_log_level_accepts_every_allowed_name(monkeypatch):
    for name in ALLOWED_LOG_LEVELS:
        level, warning = resolve_log_level(name)
        assert level == name
        assert warning is None


@pytest.mark.parametrize("value", [None, "", "  "])
def test_resolve_log_level_treats_missing_values_as_default(value):
    level, warning = resolve_log_level(value)

    assert level == DEFAULT_LOG_LEVEL
    assert warning is None


def test_resolve_log_level_reports_warning_for_invalid_value():
    level, warning = resolve_log_level("verbose")

    assert level == DEFAULT_LOG_LEVEL
    assert warning is not None
    assert "verbose" in warning


def test_explicit_level_argument_overrides_environment(monkeypatch):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "DEBUG")

    effective = configure_logging(level="error")

    assert effective == "ERROR"
    assert logging.getLogger().level == logging.ERROR


def test_configure_logging_is_idempotent_and_does_not_duplicate_handlers(monkeypatch, capsys):
    monkeypatch.delenv(LOG_LEVEL_ENV_VAR, raising=False)

    configure_logging()
    configure_logging()

    logger = logging.getLogger("app")
    logger.warning("only once")
    stderr = capsys.readouterr().err

    assert stderr.count("only once") == 1


def test_log_lines_contain_timestamp_level_and_logger_name(monkeypatch, capsys):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "INFO")
    configure_logging()

    logging.getLogger("app.worker").warning("something happened")
    stderr = capsys.readouterr().err

    match = LOG_LINE.search(stderr)
    assert match is not None
    assert match.group("level") == "WARNING"
    assert match.group("logger") == "app.worker"
    assert match.group("message") == "something happened"


def test_debug_messages_are_filtered_at_info_level(monkeypatch, capsys):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "INFO")
    configure_logging()

    logger = logging.getLogger("app")
    logger.debug("hidden diagnostic")
    logger.info("visible diagnostic")
    stderr = capsys.readouterr().err

    assert "hidden diagnostic" not in stderr
    assert "visible diagnostic" in stderr


def test_invalid_env_level_does_not_prevent_later_logging(monkeypatch, capsys):
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "not-a-level")
    configure_logging()

    logging.getLogger("app").info("still running")
    stderr = capsys.readouterr().err

    assert "still running" in stderr
