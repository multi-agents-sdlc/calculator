"""Tests for environment based configuration."""

from __future__ import annotations

import logging

import pytest

from app.config import (
    DEFAULT_LOG_LEVEL,
    LOG_LEVEL_ENV_VAR,
    load_log_level,
    parse_log_level,
)


def test_default_level_is_info_when_variable_is_missing() -> None:
    setting = load_log_level({})

    assert DEFAULT_LOG_LEVEL == logging.INFO
    assert setting.level == logging.INFO
    assert setting.name == "INFO"
    assert setting.raw_value is None
    assert setting.is_valid is True
    assert setting.warning_message is None


def test_default_level_is_info_when_variable_is_empty() -> None:
    setting = load_log_level({LOG_LEVEL_ENV_VAR: "   "})

    assert setting.level == logging.INFO
    assert setting.is_valid is True
    assert setting.warning_message is None


@pytest.mark.parametrize(
    ("raw_value", "expected"),
    [
        ("DEBUG", logging.DEBUG),
        ("debug", logging.DEBUG),
        ("Info", logging.INFO),
        ("WARNING", logging.WARNING),
        ("ERROR", logging.ERROR),
        ("CRITICAL", logging.CRITICAL),
    ],
)
def test_valid_levels_are_mapped(raw_value: str, expected: int) -> None:
    setting = parse_log_level(raw_value)

    assert setting.level == expected
    assert setting.raw_value == raw_value.strip()
    assert setting.is_valid is True
    assert setting.warning_message is None
    assert setting.source == f"{LOG_LEVEL_ENV_VAR}={raw_value.strip()!r}"


def test_debug_level_from_environment_mapping() -> None:
    setting = load_log_level({LOG_LEVEL_ENV_VAR: "DEBUG"})

    assert setting.level == logging.DEBUG
    assert setting.name == "DEBUG"
    assert setting.is_valid is True


def test_invalid_value_falls_back_to_info_with_warning() -> None:
    setting = load_log_level({LOG_LEVEL_ENV_VAR: "invalido"})

    assert setting.level == logging.INFO
    assert setting.name == "INFO"
    assert setting.is_valid is False

    warning = setting.warning_message
    assert warning is not None
    assert "invalido" in warning
    assert LOG_LEVEL_ENV_VAR in warning
    assert "INFO" in warning


def test_reads_real_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(LOG_LEVEL_ENV_VAR, "ERROR")
    assert load_log_level().level == logging.ERROR

    monkeypatch.delenv(LOG_LEVEL_ENV_VAR)
    assert load_log_level().level == logging.INFO
