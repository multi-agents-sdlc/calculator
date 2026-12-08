"""Testes da configuracao de logging."""

from __future__ import annotations

import io
import logging

import pytest

from calculator.logging_config import (
    DEFAULT_LEVEL,
    LOG_FORMAT,
    ROOT_LOGGER_NAME,
    VERBOSE_LEVEL,
    configure_logging,
    get_logger,
)


def test_configure_logging_defaults_to_info_level() -> None:
    stream = io.StringIO()
    logger = configure_logging(stream=stream)

    logger.debug("detalhe")
    logger.info("informativo")
    output = stream.getvalue()

    assert logger.name == ROOT_LOGGER_NAME
    assert logger.level == DEFAULT_LEVEL == logging.INFO
    assert "informativo" in output
    assert "detalhe" not in output


def test_configure_logging_verbose_enables_debug_level() -> None:
    stream = io.StringIO()
    logger = configure_logging(verbose=True, stream=stream)

    logger.debug("detalhe")
    output = stream.getvalue()

    assert logger.level == VERBOSE_LEVEL == logging.DEBUG
    assert "detalhe" in output
    assert "DEBUG" in output


def test_log_line_contains_timestamp_level_and_logger_name() -> None:
    stream = io.StringIO()
    logger = configure_logging(stream=stream)

    logger.info("mensagem de teste")
    line = stream.getvalue().strip()

    assert LOG_FORMAT.startswith("%(asctime)s")
    assert "INFO" in line
    assert ROOT_LOGGER_NAME in line
    assert "mensagem de teste" in line
    # timestamp ISO-8601 no inicio da linha (ex.: 2024-01-01T10:00:00+0000)
    timestamp = line.split(" ")[0]
    assert len(timestamp) >= len("2024-01-01T10:00:00")
    assert timestamp[4] == "-"
    assert timestamp[7] == "-"
    assert timestamp[10] == "T"


def test_configure_logging_writes_to_stderr_by_default(
    capsys: pytest.CaptureFixture[str],
) -> None:
    logger = configure_logging()
    logger.info("mensagem em stderr")
    captured = capsys.readouterr()

    assert "mensagem em stderr" in captured.err
    assert captured.out == ""


def test_configure_logging_does_not_propagate_to_root() -> None:
    stream = io.StringIO()
    logger = configure_logging(stream=stream)

    assert logger.propagate is False
    assert len(logger.handlers) == 1


def test_configure_logging_is_idempotent() -> None:
    first = configure_logging(verbose=False)
    second = configure_logging(verbose=True)

    assert first is second
    assert len(first.handlers) == 1
    assert first.level == VERBOSE_LEVEL


def test_get_logger_returns_child_of_application_logger() -> None:
    assert get_logger().name == ROOT_LOGGER_NAME
    assert get_logger("cli").name == f"{ROOT_LOGGER_NAME}.cli"
