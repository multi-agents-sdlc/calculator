"""Testes da configuração por variáveis de ambiente."""

from __future__ import annotations

import dataclasses
import logging

import pytest

from app.config import (
    DEFAULT_LOG_LEVEL_NAME,
    ENV_LOG_LEVEL,
    Settings,
    available_log_levels,
    describe_invalid_log_level,
    load_settings,
    parse_log_level,
)


def test_info_is_the_default_when_variable_is_absent() -> None:
    settings = load_settings({})

    assert settings.log_level == logging.INFO
    assert settings.log_level_name == DEFAULT_LOG_LEVEL_NAME == "INFO"
    assert settings.raw_log_level is None
    assert settings.log_level_is_valid is True
    assert describe_invalid_log_level(settings) is None


@pytest.mark.parametrize(
    ("raw_value", "expected_level", "expected_name"),
    [
        ("DEBUG", logging.DEBUG, "DEBUG"),
        ("debug", logging.DEBUG, "DEBUG"),
        ("  Info  ", logging.INFO, "INFO"),
        ("WARNING", logging.WARNING, "WARNING"),
        ("error", logging.ERROR, "ERROR"),
        ("CRITICAL", logging.CRITICAL, "CRITICAL"),
    ],
)
def test_known_levels_are_mapped(
    raw_value: str, expected_level: int, expected_name: str
) -> None:
    level, name, is_valid = parse_log_level(raw_value)

    assert (level, name, is_valid) == (expected_level, expected_name, True)
    assert expected_name in available_log_levels()


@pytest.mark.parametrize("raw_value", ["invalido", "", "   ", "TRACE", "10", "DEBUG1"])
def test_unknown_values_fall_back_to_info(raw_value: str) -> None:
    level, name, is_valid = parse_log_level(raw_value)

    assert (level, name, is_valid) == (logging.INFO, "INFO", False)


def test_load_settings_keeps_raw_value_and_flags_invalid_input() -> None:
    settings = load_settings({ENV_LOG_LEVEL: "invalido"})

    assert settings.log_level == logging.INFO
    assert settings.log_level_name == "INFO"
    assert settings.raw_log_level == "invalido"
    assert settings.log_level_is_valid is False


def test_invalid_value_produces_warning_message() -> None:
    settings = load_settings({ENV_LOG_LEVEL: "invalido"})
    message = describe_invalid_log_level(settings)

    assert message is not None
    assert "invalido" in message
    assert "INFO" in message


def test_load_settings_reads_process_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "debug")

    settings = load_settings()

    assert settings.log_level == logging.DEBUG
    assert settings.log_level_name == "DEBUG"


def test_load_settings_does_not_mutate_the_mapping() -> None:
    env = {ENV_LOG_LEVEL: "DEBUG", "OUTRA": "valor"}

    load_settings(env)

    assert env == {ENV_LOG_LEVEL: "DEBUG", "OUTRA": "valor"}


def test_settings_are_immutable() -> None:
    settings = Settings()

    with pytest.raises(dataclasses.FrozenInstanceError):
        settings.log_level = logging.DEBUG  # type: ignore[misc]
