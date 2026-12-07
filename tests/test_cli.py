"""Testes de integração da CLI (``python -m app`` e entry point ``app``).

Os testes correm a aplicação num subprocesso com o interpretador actual, sem
rede e sem escrever no repositório.
"""

from __future__ import annotations

import contextlib
import io
import logging
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from app import __version__  # noqa: E402  (import após ajuste de sys.path)
from app import cli  # noqa: E402

SEMVER = re.compile(r"^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.\-]+)?$")


def _environment(**extra: str) -> dict[str, str]:
    """Ambiente limpo e reprodutível para correr a aplicação em subprocesso."""
    env = {
        key: value
        for key, value in os.environ.items()
        if key not in {"APP_LOG_LEVEL", "PYTHONPATH"}
    }
    env["PYTHONPATH"] = str(SRC)
    # Largura fixa para que a formatação do `--help` não dependa do terminal.
    env["COLUMNS"] = "200"
    env.update(extra)
    return env


def run_module(*args: str, **env_extra: str) -> subprocess.CompletedProcess[str]:
    """Executa ``python -m app`` com os argumentos indicados."""
    return subprocess.run(
        [sys.executable, "-m", "app", *args],
        cwd=ROOT,
        env=_environment(**env_extra),
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
    )


class ModuleEntryPointTests(unittest.TestCase):
    """Valida o contrato observável de ``python -m app``."""

    def test_help_prints_description_and_options(self) -> None:
        result = run_module("--help")

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("usage: app", result.stdout)
        self.assertIn("Aplicação de consola (esqueleto)", result.stdout)
        self.assertIn("--version", result.stdout)
        self.assertIn("Mostra a versão da aplicação e termina.", result.stdout)
        self.assertIn("APP_LOG_LEVEL", result.stdout)
        self.assertEqual(result.stderr, "")

    def test_version_flag_prints_declared_version(self) -> None:
        result = run_module("--version")

        self.assertEqual(result.returncode, 0, result.stderr)
        printed = result.stdout.strip()
        self.assertEqual(printed, f"app {__version__}")
        self.assertRegex(printed.split(" ", 1)[1], SEMVER)

    def test_unknown_option_exits_with_usage_error(self) -> None:
        result = run_module("--not-a-flag")

        self.assertEqual(result.returncode, 2)
        self.assertIn("usage: app", result.stderr)
        self.assertIn("--not-a-flag", result.stderr)
        self.assertEqual(result.stdout, "")

    def test_debug_level_is_honoured_from_environment(self) -> None:
        result = run_module(APP_LOG_LEVEL="DEBUG")

        self.assertEqual(result.returncode, 0, result.stderr)
        stderr_lines = result.stderr.strip().splitlines()
        self.assertTrue(stderr_lines)
        self.assertRegex(
            stderr_lines[0],
            r"^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} DEBUG app: ",
        )
        self.assertIn(f"Versão em execução: {__version__}", result.stderr)

    def test_default_level_suppresses_debug_output(self) -> None:
        result = run_module()

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn("DEBUG", result.stderr)
        self.assertIn("INFO app:", result.stderr)

    def test_invalid_level_warns_and_continues_with_info(self) -> None:
        result = run_module(APP_LOG_LEVEL="LOUD")

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("WARNING", result.stderr)
        self.assertIn("APP_LOG_LEVEL", result.stderr)
        self.assertIn("INFO", result.stderr)
        self.assertEqual(result.stdout, "")


class MainFunctionTests(unittest.TestCase):
    """Valida ``main()`` directamente, sem subprocesso."""

    def setUp(self) -> None:
        logger = logging.getLogger("app")
        self._previous_handlers = list(logger.handlers)
        self._previous_level = logger.level
        self._previous_propagate = logger.propagate
        self._previous_env_level = os.environ.pop("APP_LOG_LEVEL", None)

    def tearDown(self) -> None:
        logger = logging.getLogger("app")
        for handler in list(logger.handlers):
            logger.removeHandler(handler)
            handler.close()
        for handler in self._previous_handlers:
            logger.addHandler(handler)
        logger.setLevel(self._previous_level)
        logger.propagate = self._previous_propagate
        if self._previous_env_level is not None:
            os.environ["APP_LOG_LEVEL"] = self._previous_env_level

    def test_returns_zero_without_arguments(self) -> None:
        stdout = io.StringIO()
        stderr = io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            exit_code = cli.main([])

        self.assertEqual(exit_code, 0)
        self.assertEqual(stdout.getvalue(), "")
        self.assertIn("INFO app:", stderr.getvalue())

    def test_parser_declares_program_name_and_version_action(self) -> None:
        parser = cli.build_parser()

        self.assertEqual(parser.prog, "app")
        self.assertEqual(parser.description, cli.DESCRIPTION)


@unittest.skipUnless(
    shutil.which("app") is not None,
    "comando de consola não está no PATH (instalar com `pip install -e .`)",
)
class ConsoleScriptTests(unittest.TestCase):
    """Verifica o entry point declarado em ``pyproject.toml``."""

    def test_console_script_version(self) -> None:
        result = subprocess.run(
            ["app", "--version"],
            cwd=ROOT,
            env=_environment(),
            capture_output=True,
            text=True,
            timeout=60,
            check=False,
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.strip(), f"app {__version__}")

    def test_console_script_help(self) -> None:
        result = subprocess.run(
            ["app", "--help"],
            cwd=ROOT,
            env=_environment(),
            capture_output=True,
            text=True,
            timeout=60,
            check=False,
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("usage: app", result.stdout)


if __name__ == "__main__":
    unittest.main()
