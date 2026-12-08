"""Testes da configuração base de logging."""

from __future__ import annotations

import logging

import pytest

from app.logging_setup import (
    LOGGER_NAME,
    configure_logging,
    get_logger,
    is_app_handler,
)


def _app_handlers() -> list[logging.Handler]:
    return [handler for handler in logging.getLogger().handlers if is_app_handler(handler)]


def test_default_level_is_info() -> None:
    root = configure_logging()

    assert root.level == logging.INFO
    assert len(_app_handlers()) == 1


def test_log_line_has_timestamp_level_and_logger_name(
    capsys: pytest.CaptureFixture[str],
) -> None:
    configure_logging(logging.DEBUG)

    get_logger("demo").debug("mensagem de depuração")

    captured = capsys.readouterr()
    assert captured.out == ""
    lines = captured.err.splitlines()
    assert len(lines) == 1

    timestamp, level, logger_name, _, message = lines[0].split(" ", 4)
    assert len(timestamp) >= 19  # YYYY-MM-DDTHH:MM:SS+ZZZZ
    assert timestamp[4] == "-" and timestamp[10] == "T"
    assert level == "DEBUG"
    assert logger_name == "app.demo"
    assert message.endswith("mensagem de depuração")


def test_debug_messages_are_suppressed_at_info_level(
    capsys: pytest.CaptureFixture[str],
) -> None:
    configure_logging(logging.INFO)
    logger = get_logger("demo")

    logger.debug("não deve aparecer")
    logger.info("deve aparecer")

    err = capsys.readouterr().err
    assert "não deve aparecer" not in err
    assert "deve aparecer" in err


def test_repeated_calls_do_not_duplicate_handlers(
    capsys: pytest.CaptureFixture[str],
) -> None:
    configure_logging(logging.INFO)
    configure_logging(logging.INFO)
    configure_logging(logging.INFO)

    assert len(_app_handlers()) == 1

    get_logger("demo").info("mensagem única")
    assert capsys.readouterr().err.count("mensagem única") == 1


def test_repeated_calls_update_the_effective_level(
    capsys: pytest.CaptureFixture[str],
) -> None:
    configure_logging(logging.DEBUG)
    configure_logging(logging.WARNING)

    logger = get_logger("demo")
    logger.debug("debug omitido")
    logger.warning("aviso emitido")

    err = capsys.readouterr().err
    assert "debug omitido" not in err
    assert "aviso emitido" in err
    assert len(_app_handlers()) == 1


def test_handlers_of_third_parties_are_preserved() -> None:
    root = logging.getLogger()
    foreign = logging.NullHandler()
    root.addHandler(foreign)
    try:
        configure_logging()
        assert foreign in root.handlers
        assert len(_app_handlers()) == 1
    finally:
        root.removeHandler(foreign)


def test_logs_are_written_to_stderr_not_stdout(
    capsys: pytest.CaptureFixture[str],
) -> None:
    configure_logging(logging.INFO)

    get_logger().info("diagnóstico")

    captured = capsys.readouterr()
    assert "diagnóstico" not in captured.out
    assert "diagnóstico" in captured.err


def test_get_logger_namespaces_names() -> None:
    assert get_logger() is logging.getLogger(LOGGER_NAME)
    assert get_logger("cli").name == "app.cli"
    assert get_logger("app.cli") is logging.getLogger("app.cli")
