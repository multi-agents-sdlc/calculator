"""Tests for the console logging setup."""

from __future__ import annotations

import logging
import re

import pytest

from app.logging_setup import LOG_FORMAT, configure_logging

TIMESTAMP_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2} ")


def _app_handlers() -> list[logging.Handler]:
    return [
        handler
        for handler in logging.getLogger().handlers
        if getattr(handler, "_app_console_handler", False)
    ]


def test_default_format_contains_timestamp_level_and_logger_name() -> None:
    assert "%(asctime)s" in LOG_FORMAT
    assert "%(levelname)s" in LOG_FORMAT
    assert "%(name)s" in LOG_FORMAT


def test_logs_are_written_to_stderr_with_expected_format(
    capsys: pytest.CaptureFixture[str],
) -> None:
    configure_logging(logging.DEBUG)

    logging.getLogger("app.tests").debug("mensagem de debug")

    captured = capsys.readouterr()
    assert captured.out == ""

    lines = captured.err.strip().splitlines()
    assert len(lines) == 1
    line = lines[0]
    assert TIMESTAMP_PATTERN.match(line), line
    assert " DEBUG " in line
    assert "app.tests" in line
    assert line.endswith("mensagem de debug")


def test_configure_logging_twice_does_not_duplicate_handlers(
    capsys: pytest.CaptureFixture[str],
) -> None:
    configure_logging(logging.INFO)
    configure_logging(logging.INFO)

    assert len(_app_handlers()) == 1

    logging.getLogger("app.tests").info("emitido uma vez")
    assert capsys.readouterr().err.count("emitido uma vez") == 1


def test_configure_logging_returns_to_requested_level(
    capsys: pytest.CaptureFixture[str],
) -> None:
    configure_logging(logging.DEBUG)
    configure_logging(logging.WARNING)

    root = logging.getLogger()
    assert root.level == logging.WARNING
    assert len(_app_handlers()) == 1

    logger = logging.getLogger("app.tests")
    logger.debug("nivel demasiado baixo")
    logger.info("tambem filtrado")
    logger.warning("visivel")

    err = capsys.readouterr().err
    assert "nivel demasiado baixo" not in err
    assert "tambem filtrado" not in err
    assert " WARNING " in err
    assert err.count("visivel") == 1


def test_debug_level_enables_debug_records(capsys: pytest.CaptureFixture[str]) -> None:
    configure_logging(logging.DEBUG)
    logging.getLogger("app.tests").debug("detalhe")

    assert "detalhe" in capsys.readouterr().err
