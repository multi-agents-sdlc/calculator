"""Smoke tests da estrutura do projeto e do ponto de entrada.

Cobrem apenas o âmbito desta tarefa: o projeto importa sem dependências
externas e ``python3 main.py`` arranca e termina sem stack trace.
"""

from __future__ import annotations

import io
import subprocess
import sys
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from calculator import cli, operations, parser  # noqa: E402


class ProjectStructureTest(unittest.TestCase):
    """A estrutura mínima esperada existe no repositório."""

    def test_entrypoint_file_exists(self) -> None:
        self.assertTrue((PROJECT_ROOT / "main.py").is_file())

    def test_calculator_package_files_exist(self) -> None:
        package = PROJECT_ROOT / "calculator"
        for filename in ("__init__.py", "operations.py", "parser.py"):
            with self.subTest(filename=filename):
                self.assertTrue((package / filename).is_file())

    def test_modules_expose_expected_contract(self) -> None:
        self.assertEqual(operations.OPERATORS, ("+", "-", "*", "/"))
        self.assertTrue(callable(parser.parse_expression))
        self.assertTrue(issubclass(parser.ParseError, ValueError))
        self.assertTrue(callable(cli.run))


class CommandLineStartupTest(unittest.TestCase):
    """A aplicação arranca e termina de forma limpa."""

    def test_run_returns_zero_and_prints_welcome_message(self) -> None:
        stdout = io.StringIO()

        exit_code = cli.run(stdout=stdout)

        self.assertEqual(exit_code, 0)
        self.assertIn("calculadora", stdout.getvalue())

    def test_main_script_runs_without_stack_trace(self) -> None:
        result = subprocess.run(
            [sys.executable, "main.py"],
            cwd=str(PROJECT_ROOT),
            stdin=subprocess.DEVNULL,
            capture_output=True,
            text=True,
            timeout=60,
        )

        self.assertEqual(result.returncode, 0)
        self.assertEqual(result.stderr, "")
        self.assertIn("calculadora", result.stdout)


if __name__ == "__main__":
    unittest.main()
