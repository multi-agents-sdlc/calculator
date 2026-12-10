"""Smoke tests do esqueleto do projeto: estrutura e arranque.

Cobrem apenas o âmbito desta tarefa (o projeto arranca sem erros de import e
sem dependências externas). O parsing e as operações serão testados nas
tarefas seguintes.
"""
from __future__ import annotations

import io
import subprocess
import sys
import unittest
from pathlib import Path

import calculator
from calculator import operations, parser
from calculator.cli import WELCOME_MESSAGE, run

PROJECT_ROOT = Path(__file__).resolve().parent.parent

REQUIRED_FILES = (
    "main.py",
    "calculator/__init__.py",
    "calculator/cli.py",
    "calculator/operations.py",
    "calculator/parser.py",
)


class ProjectStructureTests(unittest.TestCase):
    """O esqueleto pedido existe e está organizado como esperado."""

    def test_required_files_exist(self) -> None:
        for relative_path in REQUIRED_FILES:
            with self.subTest(path=relative_path):
                self.assertTrue(
                    (PROJECT_ROOT / relative_path).is_file(),
                    f"ficheiro em falta: {relative_path}",
                )

    def test_package_exposes_modules(self) -> None:
        self.assertEqual(sorted(calculator.__all__), ["cli", "operations", "parser"])
        self.assertIsInstance(operations.OPERATORS, tuple)
        self.assertTrue(issubclass(parser.ParseError, ValueError))

    def test_entrypoint_has_no_calculation_logic(self) -> None:
        source = (PROJECT_ROOT / "main.py").read_text(encoding="utf-8")

        self.assertIn("calculator.cli", source)
        self.assertNotIn("operations", source)
        self.assertNotIn("parser", source)
        self.assertNotIn("eval(", source)
        self.assertNotIn("exec(", source)


class CliEntrypointTests(unittest.TestCase):
    """O ponto de entrada arranca e devolve um código de saída limpo."""

    def test_run_prints_welcome_and_returns_zero(self) -> None:
        buffer = io.StringIO()

        exit_code = run(stdout=buffer)

        self.assertEqual(exit_code, 0)
        self.assertIn(WELCOME_MESSAGE, buffer.getvalue())

    def test_main_script_runs_without_stack_trace(self) -> None:
        result = subprocess.run(
            [sys.executable, "main.py"],
            cwd=str(PROJECT_ROOT),
            stdin=subprocess.DEVNULL,
            capture_output=True,
            text=True,
            timeout=60,
        )

        self.assertEqual(result.returncode, 0, msg=result.stderr)
        self.assertEqual(result.stderr, "")
        self.assertIn(WELCOME_MESSAGE, result.stdout)


if __name__ == "__main__":
    unittest.main()
