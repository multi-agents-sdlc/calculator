"""Testes do contrato de interação da consola."""

import io
import unittest

from calculator import console


class ScriptedInput:
    """Simula as linhas introduzidas na consola e registra os prompts."""

    def __init__(self, *values):
        self._values = list(values)
        self.prompts = []

    def __call__(self, prompt=""):
        self.prompts.append(prompt)
        if not self._values:
            raise EOFError
        return self._values.pop(0)


class ConsoleTestCase(unittest.TestCase):
    def run_console(self, *values):
        read_input = ScriptedInput(*values)
        output, error = io.StringIO(), io.StringIO()
        exit_code = console.run_once(
            read_input=read_input,
            write_output=lambda message: output.write(message + "\n"),
            write_error=lambda message: error.write(message + "\n"),
        )
        return exit_code, output.getvalue(), error.getvalue(), read_input.prompts


class InteractionContractTests(ConsoleTestCase):
    def test_asks_operand_then_operator_then_operand(self):
        _, _, _, prompts = self.run_console("1", "+", "2")
        self.assertEqual(
            prompts,
            [
                "Primeiro operando: ",
                "Operador (+, -, *, /): ",
                "Segundo operando: ",
            ],
        )

    def test_prompts_mention_supported_operators(self):
        self.assertIn("+, -, *, /", console.OPERATOR_PROMPT)


class SuccessfulOperationTests(ConsoleTestCase):
    def test_addition(self):
        exit_code, output, error, _ = self.run_console("7", "+", "5")
        self.assertEqual(exit_code, 0)
        self.assertEqual(output, "Resultado: 12\n")
        self.assertEqual(error, "")

    def test_subtraction(self):
        exit_code, output, _, _ = self.run_console("4", "-", "7")
        self.assertEqual(exit_code, 0)
        self.assertEqual(output, "Resultado: -3\n")

    def test_multiplication(self):
        exit_code, output, _, _ = self.run_console("6", "*", "7")
        self.assertEqual(exit_code, 0)
        self.assertEqual(output, "Resultado: 42\n")

    def test_division_keeps_decimal_part(self):
        exit_code, output, _, _ = self.run_console("7", "/", "2")
        self.assertEqual(exit_code, 0)
        self.assertEqual(output, "Resultado: 3.5\n")

    def test_division_without_decimal_part(self):
        exit_code, output, _, _ = self.run_console("8", "/", "2")
        self.assertEqual(exit_code, 0)
        self.assertEqual(output, "Resultado: 4\n")

    def test_operands_accept_decimal_numbers(self):
        exit_code, output, _, _ = self.run_console("1.5", "+", "2.5")
        self.assertEqual(exit_code, 0)
        self.assertEqual(output, "Resultado: 4\n")


class InvalidInputTests(ConsoleTestCase):
    def test_division_by_zero_reports_clear_error_without_traceback(self):
        exit_code, output, error, _ = self.run_console("8", "/", "0")
        self.assertEqual(exit_code, 1)
        self.assertEqual(output, "")
        self.assertIn("divisão por zero", error)
        self.assertNotIn("Traceback", error)
        self.assertNotIn("Traceback", output)

    def test_unsupported_operator_lists_supported_operators(self):
        exit_code, output, error, _ = self.run_console("1", "//", "2")
        self.assertEqual(exit_code, 1)
        self.assertEqual(output, "")
        self.assertIn("'//'", error)
        self.assertIn("+, -, *, /", error)

    def test_non_numeric_operand_identifies_invalid_entry(self):
        exit_code, output, error, _ = self.run_console("abc", "+", "2")
        self.assertEqual(exit_code, 1)
        self.assertEqual(output, "")
        self.assertIn("'abc'", error)
        self.assertIn("Primeiro operando", error)

    def test_empty_operand_is_reported(self):
        exit_code, _, error, _ = self.run_console("   ", "+", "2")
        self.assertEqual(exit_code, 1)
        self.assertIn("entrada em falta", error)

    def test_closed_input_is_reported(self):
        exit_code, output, error, _ = self.run_console("1")
        self.assertEqual(exit_code, 1)
        self.assertEqual(output, "")
        self.assertIn("entrada terminada", error)


class ResultFormattingTests(unittest.TestCase):
    def test_whole_numbers_have_no_decimal_part(self):
        self.assertEqual(console.format_result(4.0), "4")

    def test_decimal_part_is_preserved(self):
        self.assertEqual(console.format_result(3.5), "3.5")

    def test_float_noise_is_trimmed(self):
        self.assertEqual(console.format_result(0.1 + 0.2), "0.3")


if __name__ == "__main__":
    unittest.main()
