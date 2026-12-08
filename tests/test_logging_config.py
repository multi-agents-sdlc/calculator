"""Testes da configuração de logging baseada em ambiente."""

from __future__ import annotations

import io
import logging
import os
import unittest
from unittest import mock

from app import logging_config


class ResolveLogLevelTests(unittest.TestCase):
    """Resolução do nível a partir do argumento ou de ``APP_LOG_LEVEL``."""

    def test_nivel_valido_pelo_argumento(self) -> None:
        self.assertEqual(logging_config.resolve_log_level("DEBUG"), (logging.DEBUG, None))

    def test_nivel_em_minusculas_e_aceite(self) -> None:
        self.assertEqual(logging_config.resolve_log_level("warning"), (logging.WARNING, None))

    def test_nivel_valido_pela_variavel_de_ambiente(self) -> None:
        with mock.patch.dict(os.environ, {logging_config.LOG_LEVEL_ENV_VAR: "ERROR"}):
            self.assertEqual(logging_config.resolve_log_level(), (logging.ERROR, None))

    def test_variavel_ausente_recai_em_info(self) -> None:
        with mock.patch.dict(os.environ, {}, clear=True):
            self.assertEqual(logging_config.resolve_log_level(), (logging.INFO, None))

    def test_variavel_vazia_recai_em_info(self) -> None:
        with mock.patch.dict(os.environ, {logging_config.LOG_LEVEL_ENV_VAR: "   "}):
            self.assertEqual(logging_config.resolve_log_level(), (logging.INFO, None))

    def test_valor_invalido_recai_em_info_e_reporta_o_valor(self) -> None:
        level, invalid = logging_config.resolve_log_level("verboso")

        self.assertEqual(level, logging.INFO)
        self.assertEqual(invalid, "verboso")

    def test_valor_numerico_e_rejeitado(self) -> None:
        level, invalid = logging_config.resolve_log_level("10")

        self.assertEqual(level, logging.INFO)
        self.assertEqual(invalid, "10")


class ConfigureLoggingTests(unittest.TestCase):
    """Configuração efectiva do logger raiz."""

    def setUp(self) -> None:
        root = logging.getLogger()
        self._saved_handlers = root.handlers[:]
        self._saved_level = root.level

    def tearDown(self) -> None:
        root = logging.getLogger()
        for handler in root.handlers[:]:
            root.removeHandler(handler)
            handler.close()
        for handler in self._saved_handlers:
            root.addHandler(handler)
        root.setLevel(self._saved_level)

    def test_nivel_debug_escreve_mensagens_com_timestamp_nivel_e_logger(self) -> None:
        stream = io.StringIO()

        level = logging_config.configure_logging("DEBUG", stream=stream)
        logging.getLogger("app.demo").debug("mensagem de teste")

        self.assertEqual(level, logging.DEBUG)
        output = stream.getvalue()
        self.assertRegex(output, r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}")
        self.assertIn("DEBUG", output)
        self.assertIn("app.demo", output)
        self.assertIn("mensagem de teste", output)

    def test_nivel_info_filtra_mensagens_de_debug(self) -> None:
        stream = io.StringIO()

        logging_config.configure_logging("INFO", stream=stream)
        logging.getLogger("app.demo").debug("não deve aparecer")
        logging.getLogger("app.demo").info("deve aparecer")

        output = stream.getvalue()
        self.assertNotIn("não deve aparecer", output)
        self.assertIn("deve aparecer", output)

    def test_valor_invalido_regista_aviso_e_nao_interrompe(self) -> None:
        stream = io.StringIO()

        level = logging_config.configure_logging("verboso", stream=stream)

        self.assertEqual(level, logging.INFO)
        output = stream.getvalue()
        self.assertIn("WARNING", output)
        self.assertIn(logging_config.LOG_LEVEL_ENV_VAR, output)
        self.assertIn("verboso", output)
        self.assertIn("INFO", output)

    def test_variavel_de_ambiente_e_respeitada(self) -> None:
        stream = io.StringIO()

        with mock.patch.dict(os.environ, {logging_config.LOG_LEVEL_ENV_VAR: "DEBUG"}):
            level = logging_config.configure_logging(stream=stream)

        self.assertEqual(level, logging.DEBUG)
        self.assertEqual(logging.getLogger().level, logging.DEBUG)

    def test_destino_por_omissao_e_stderr(self) -> None:
        stream = io.StringIO()

        with mock.patch("sys.stderr", stream):
            level = logging_config.configure_logging("INFO")
            logging.getLogger("app.demo").info("olá stderr")

        self.assertEqual(level, logging.INFO)
        self.assertIn("olá stderr", stream.getvalue())

    def test_configuracao_e_idempotente(self) -> None:
        logging_config.configure_logging("INFO", stream=io.StringIO())
        logging_config.configure_logging("DEBUG", stream=io.StringIO())

        self.assertEqual(len(logging.getLogger().handlers), 1)


if __name__ == "__main__":
    unittest.main()
