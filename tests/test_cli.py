"""Testes do esqueleto da CLI e da estrutura do projeto.

Estes testes não exercitam aritmética (implementada em tarefa dependente):
as funções de cálculo são substituídas por fakes determinísticos, de forma a
provar apenas o prompt, o comando de saída, a validação e o despacho.
"""

from __future__ import annotations

import contextlib
import importlib.util
import io
import pathlib
import subprocess
import sys
import unittest
from typing import ContextManager
from unittest import mock

from calc import cli
from calc.operations import Number, Operation

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]


def fake_operation(result: Number) -> tuple[Operation, list[tuple[Number, Number]]]:
    """Devolve uma operação de teste que registra os operandos recebidos."""

    calls: list[tuple[Number, Number]] = []

    def calculate(left: Number, right: Number) -> Number:
        calls.append((left, right))
        return result

    return Operation("adição", ("adicao", "+"), calculate), calls


class PackageStructureTests(unittest.TestCase):
    def test_package_exposes_main(self) -> None:
        import calc

        self.assertTrue(callable(calc.main))

    def test_main_module_exists(self) -> None:
        self.assertIsNotNone(importlib.util.find_spec("calc.__main__"))

    def test_module_entry_point_runs(self) -> None:
        completed = subprocess.run(
            [sys.executable, "-m", "calc", "--help"],
            cwd=REPO_ROOT,
            capture_output=True,
            text=True,
            check=False,
        )

        self.assertEqual(completed.returncode, 0, completed.stderr)
        self.assertIn("utilização", completed.stdout)


class OperandParsingTests(unittest.TestCase):
    def test_integers_keep_integer_type(self) -> None:
        parsed = cli.parse_operand("2")

        self.assertEqual(parsed, 2)
        self.assertIsInstance(parsed, int)

    def test_accepts_dot_and_comma_decimals(self) -> None:
        self.assertEqual(cli.parse_operand("2.5"), 2.5)
        self.assertEqual(cli.parse_operand("2,5"), 2.5)
        self.assertEqual(cli.parse_operand(" -3,5 "), -3.5)

    def test_rejects_non_numeric_operand(self) -> None:
        with self.assertRaises(cli.InvalidOperandError):
            cli.parse_operand("abc", "operando 2")

    def test_formats_results_consistently(self) -> None:
        self.assertEqual(cli.format_number(5), "5")
        self.assertEqual(cli.format_number(-3), "-3")
        self.assertEqual(cli.format_number(10.0), "10.0")
        self.assertEqual(cli.format_number(3.0), "3.0")


class InteractiveModeTests(unittest.TestCase):
    def run_cli(
        self,
        stdin_text: str,
        patcher: ContextManager[object] | None = None,
    ) -> tuple[int, str, str]:
        stdin = io.StringIO(stdin_text)
        stdout = io.StringIO()
        stderr = io.StringIO()
        with contextlib.ExitStack() as stack:
            stack.enter_context(mock.patch("sys.stdin", stdin))
            stack.enter_context(contextlib.redirect_stdout(stdout))
            stack.enter_context(contextlib.redirect_stderr(stderr))
            if patcher is not None:
                stack.enter_context(patcher)
            code = cli.main([])
        return code, stdout.getvalue(), stderr.getvalue()

    def test_prompt_is_presented_when_no_arguments(self) -> None:
        _, stdout, _ = self.run_cli("sair\n")

        self.assertIn(cli.BANNER, stdout)
        self.assertIn("Operação", stdout)

    def test_exit_command_ends_session_with_zero_code(self) -> None:
        code, _, stderr = self.run_cli("sair\n")

        self.assertEqual(code, 0)
        self.assertNotIn("Traceback", stderr)

    def test_end_of_input_ends_session_with_zero_code(self) -> None:
        code, _, stderr = self.run_cli("")

        self.assertEqual(code, 0)
        self.assertNotIn("Traceback", stderr)

    def test_calculation_is_dispatched_and_session_continues(self) -> None:
        operation, calls = fake_operation(5)
        patcher = mock.patch.object(cli, "resolve_operation", return_value=operation)

        code, stdout, stderr = self.run_cli("adição\n2\n3\nsair\n", patcher)

        self.assertEqual(code, 0)
        self.assertEqual(calls, [(2, 3)])
        self.assertIn("Resultado: 5", stdout)
        self.assertEqual(stderr, "")

    def test_invalid_operand_identifies_field_and_keeps_session(self) -> None:
        operation, calls = fake_operation(5)
        patcher = mock.patch.object(cli, "resolve_operation", return_value=operation)

        code, stdout, stderr = self.run_cli("adição\nabc\nadição\n2\n3\nsair\n", patcher)

        self.assertEqual(code, 0)
        self.assertIn("operando 1", stderr)
        self.assertEqual(calls, [(2, 3)])
        self.assertIn("Resultado: 5", stdout)

    def test_unknown_operation_keeps_session(self) -> None:
        code, _, stderr = self.run_cli("raiz\nsair\n")

        self.assertEqual(code, 0)
        self.assertIn("operação inválida", stderr)

    def test_division_by_zero_reports_error_and_keeps_session(self) -> None:
        operation = Operation(
            "divisão", ("divisao", "/"), lambda left, right: left / right
        )

        with mock.patch.object(cli, "resolve_operation", return_value=operation):
            code, stdout, stderr = self.run_cli("divisão\n9\n0\ndivisão\n9\n3\nsair\n")

        self.assertEqual(code, 0)
        self.assertIn("divisão por zero", stderr)
        self.assertIn("Resultado: 3.0", stdout)


class ArgumentsModeTests(unittest.TestCase):
    def test_valid_arguments_do_not_open_prompt(self) -> None:
        operation, calls = fake_operation(5)
        stdout = io.StringIO()
        with contextlib.ExitStack() as stack:
            stack.enter_context(
                mock.patch.object(cli, "resolve_operation", return_value=operation)
            )
            stack.enter_context(
                mock.patch(
                    "builtins.input",
                    side_effect=AssertionError("prompt inesperado no modo não interativo"),
                )
            )
            stack.enter_context(contextlib.redirect_stdout(stdout))
            code = cli.main(["adição", "2", "3"])

        self.assertEqual(code, 0)
        self.assertEqual(calls, [(2, 3)])
        self.assertEqual(stdout.getvalue().strip(), "5")

    def test_missing_arguments_return_usage_error(self) -> None:
        stderr = io.StringIO()
        with contextlib.redirect_stderr(stderr):
            code = cli.main(["adição", "2"])

        self.assertNotEqual(code, 0)
        self.assertIn("utilização", stderr.getvalue())

    def test_unknown_operation_returns_usage_error(self) -> None:
        stderr = io.StringIO()
        with contextlib.redirect_stderr(stderr):
            code = cli.main(["raiz", "2", "3"])

        self.assertNotEqual(code, 0)
        self.assertIn("operação inválida", stderr.getvalue())

    def test_invalid_operand_returns_usage_error(self) -> None:
        stderr = io.StringIO()
        with contextlib.redirect_stderr(stderr):
            code = cli.main(["adicao", "2", "abc"])

        self.assertNotEqual(code, 0)
        self.assertIn("operando 2", stderr.getvalue())

    def test_division_by_zero_returns_non_zero_code(self) -> None:
        operation = Operation(
            "divisão", ("divisao", "/"), lambda left, right: left / right
        )

        with mock.patch.object(cli, "resolve_operation", return_value=operation):
            stderr = io.StringIO()
            with contextlib.redirect_stderr(stderr):
                code = cli.main(["divisão", "9", "0"])

        self.assertNotEqual(code, 0)
        self.assertIn("divisão por zero", stderr.getvalue())


if __name__ == "__main__":
    unittest.main()
