"""Testes da configuração de logging controlada por ``APP_LOG_LEVEL``."""

from __future__ import annotations

import io
import logging
import sys
from pathlib import Path
import unittest

SRC = Path(__file__).resolve().parents[1] / "src"
if str(SRC) not in sys.path:  # permite correr a suíte sem `pip install -e .`
    sys.path.insert(0, str(SRC))

from app import logging_config  # noqa: E402  (import após ajuste de sys.path)

LOGGER = logging_config.LOGGER_NAME


class LoggingConfigTestCase(unittest.TestCase):
    """Garante nível efectivo, formato e destino das mensagens."""

    def setUp(self) -> None:
        logger = logging.getLogger(LOGGER)
        self._previous_handlers = list(logger.handlers)
        self._previous_level = logger.level
        self._previous_propagate = logger.propagate

    def tearDown(self) -> None:
        logger = logging.getLogger(LOGGER)
        for handler in list(logger.handlers):
            logger.removeHandler(handler)
            handler.close()
        for handler in self._previous_handlers:
            logger.addHandler(handler)
        logger.setLevel(self._previous_level)
        logger.propagate = self._previous_propagate

    def test_default_level_is_info_when_variable_is_absent(self) -> None:
        stream = io.StringIO()
        logger = logging_config.configure_logging(environ={}, stream=stream)

        self.assertEqual(logger.level, logging.INFO)
        logger.debug("não deve aparecer")
        logger.info("mensagem informativa")
        self.assertNotIn("não deve aparecer", stream.getvalue())
        self.assertIn("mensagem informativa", stream.getvalue())

    def test_valid_level_is_applied_case_insensitively(self) -> None:
        stream = io.StringIO()
        logger = logging_config.configure_logging(
            environ={"APP_LOG_LEVEL": "debug"},
            stream=stream,
        )

        self.assertEqual(logger.level, logging.DEBUG)
        logger.debug("detalhe de depuração")
        self.assertIn("detalhe de depuração", stream.getvalue())

    def test_messages_have_timestamp_level_and_logger_name(self) -> None:
        stream = io.StringIO()
        logger = logging_config.configure_logging(
            environ={"APP_LOG_LEVEL": "INFO"},
            stream=stream,
        )
        logger.info("linha formatada")

        line = stream.getvalue().strip().splitlines()[-1]
        self.assertRegex(
            line,
            r"^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} INFO app: linha formatada$",
        )

    def test_invalid_level_warns_and_falls_back_to_info(self) -> None:
        stream = io.StringIO()
        logger = logging_config.configure_logging(
            environ={"APP_LOG_LEVEL": "SUPER_VERBOSE"},
            stream=stream,
        )

        output = stream.getvalue()
        self.assertEqual(logger.level, logging.INFO)
        self.assertIn("WARNING", output)
        self.assertIn("APP_LOG_LEVEL", output)
        self.assertIn("SUPER_VERBOSE", output)
        self.assertIn("INFO", output)

    def test_empty_level_falls_back_silently(self) -> None:
        stream = io.StringIO()
        logger = logging_config.configure_logging(
            environ={"APP_LOG_LEVEL": "   "},
            stream=stream,
        )

        self.assertEqual(logger.level, logging.INFO)
        self.assertEqual(stream.getvalue(), "")

    def test_numeric_level_is_accepted(self) -> None:
        level, invalid = logging_config.parse_log_level("10")

        self.assertEqual(level, logging.DEBUG)
        self.assertIsNone(invalid)

    def test_parse_reports_invalid_value(self) -> None:
        level, invalid = logging_config.parse_log_level("nope")

        self.assertEqual(level, logging.INFO)
        self.assertEqual(invalid, "nope")

    def test_handler_writes_to_stderr_by_default(self) -> None:
        logger = logging_config.configure_logging(environ={})

        self.assertEqual(len(logger.handlers), 1)
        handler = logger.handlers[0]
        self.assertIsInstance(handler, logging.StreamHandler)
        self.assertIs(handler.stream, sys.stderr)

    def test_configuration_is_idempotent(self) -> None:
        logging_config.configure_logging(environ={})
        logger = logging_config.configure_logging(environ={})

        self.assertEqual(len(logger.handlers), 1)


if __name__ == "__main__":
    unittest.main()
