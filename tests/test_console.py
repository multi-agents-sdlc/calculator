"""Testes do fluxo da aplicação de consola.

A aplicação é exercitada com streams em memória (``io.StringIO``), pelo que os
testes correm localmente sem rede, base de dados ou autenticação.
"""

import io
import sys
import unittest

from calculator import console
from calculator.console import MENU_TEXT, run


def run_app(input_text: str):
    """Executa a aplicação com ``input_text`` e devolve (código, saída)."""
    stdin = io.StringIO(input_text)
    stdout = io.StringIO()
    exit_code = run(stdin=stdin, stdout=stdout)
    return exit_code, stdout.getvalue()


class TestMenu(unittest.TestCase):
    """A aplicação é iniciada e o menu é apresentado."""

    def test_menu_lists_all_operations_and_exit(self):
        exit_code, output = run_app("5\n")

        self.assertEqual(exit_code, 0)
        self.assertIn("1 - Adição", output)
        self.assertIn("2 - Subtração", output)
        self.assertIn("3 - Multiplicação", output)
        self.assertIn("4 - Divisão", output)
        self.assertIn("5 - Sair", output)

    def test_menu_is_presented_at_startup(self):
        _, output = run_app("5\n")
        self.assertTrue(output.startswith(MENU_TEXT))


class TestOperationsFlow(unittest.TestCase):
    """Cada operação mostra o resultado correto e regressa ao menu."""

    def assert_operation(self, input_text, expected_line):
        exit_code, output = run_app(input_text)

        self.assertEqual(exit_code, 0)
        self.assertIn(expected_line, output)
        # Regressa ao menu depois de mostrar o resultado.
        self.assertEqual(output.count(MENU_TEXT), 2)

    def test_addition(self):
        self.assert_operation("1\n2\n3\n5\n", "2 + 3 = 5")

    def test_subtraction(self):
        self.assert_operation("2\n10\n4\n5\n", "10 - 4 = 6")

    def test_multiplication(self):
        self.assert_operation("3\n6\n7\n5\n", "6 * 7 = 42")

    def test_division(self):
        self.assert_operation("4\n8\n2\n5\n", "8 / 2 = 4")

    def test_division_with_decimal_operands(self):
        self.assert_operation("4\n7\n2\n5\n", "7 / 2 = 3.5")

    def test_accepts_decimal_comma(self):
        self.assert_operation("1\n1,5\n2,5\n5\n", "1.5 + 2.5 = 4")

    def test_multiple_operations_in_single_session(self):
        exit_code, output = run_app("1\n1\n1\n3\n3\n3\n5\n")

        self.assertEqual(exit_code, 0)
        self.assertIn("1 + 1 = 2", output)
        self.assertIn("3 * 3 = 9", output)
        self.assertEqual(output.count(MENU_TEXT), 3)


class TestDivisionByZeroFlow(unittest.TestCase):
    """Divisão por zero: mensagem clara, sem resultado inválido e app ativa."""

    def test_division_by_zero_shows_error_and_keeps_running(self):
        exit_code, output = run_app("4\n1\n0\n5\n")

        self.assertEqual(exit_code, 0)
        self.assertIn(console.DIVISION_BY_ZERO_ERROR, output)
        self.assertNotIn(" / 0 = ", output)
        self.assertNotIn("Traceback", output)
        # Continua ativa: menu reapresentado após o erro.
        self.assertEqual(output.count(MENU_TEXT), 2)

    def test_app_stays_usable_after_division_by_zero(self):
        exit_code, output = run_app("4\n1\n0\n1\n4\n6\n5\n")

        self.assertEqual(exit_code, 0)
        self.assertIn(console.DIVISION_BY_ZERO_ERROR, output)
        self.assertIn("4 + 6 = 10", output)


class TestInvalidInput(unittest.TestCase):
    """Entradas e opções inválidas são comunicadas e a app permanece ativa."""

    def test_invalid_operand_is_rejected_and_reprompted(self):
        exit_code, output = run_app("1\nabc\n2\n3\n5\n")

        self.assertEqual(exit_code, 0)
        self.assertIn(console.INVALID_NUMBER_MESSAGE, output)
        self.assertIn("2 + 3 = 5", output)
        # O primeiro operando voltou a ser solicitado.
        self.assertEqual(output.count(console.FIRST_NUMBER_PROMPT), 2)
        self.assertEqual(exit_code, 0)

    def test_empty_operand_is_rejected(self):
        exit_code, output = run_app("1\n\n2\n3\n5\n")

        self.assertEqual(exit_code, 0)
        self.assertIn(console.INVALID_NUMBER_MESSAGE, output)
        self.assertIn("2 + 3 = 5", output)

    def test_invalid_second_operand_is_rejected(self):
        exit_code, output = run_app("2\n9\nxyz\n3\n5\n")

        self.assertEqual(exit_code, 0)
        self.assertIn(console.INVALID_NUMBER_MESSAGE, output)
        self.assertIn("9 - 3 = 6", output)
        self.assertEqual(output.count(console.SECOND_NUMBER_PROMPT), 2)

    def test_invalid_option_informs_and_shows_menu_again(self):
        exit_code, output = run_app("9\n5\n")

        self.assertEqual(exit_code, 0)
        self.assertIn(console.INVALID_OPTION_MESSAGE, output)
        self.assertEqual(output.count(MENU_TEXT), 2)

    def test_non_numeric_option_is_rejected(self):
        exit_code, output = run_app("soma\n5\n")

        self.assertEqual(exit_code, 0)
        self.assertIn(console.INVALID_OPTION_MESSAGE, output)
        self.assertNotIn("Traceback", output)


class TestExit(unittest.TestCase):
    """A opção de saída termina sem erro e sem operações pendentes."""

    def test_exit_returns_zero_and_farewell(self):
        exit_code, output = run_app("5\n")

        self.assertEqual(exit_code, 0)
        self.assertIn(console.FAREWELL_MESSAGE, output)
        self.assertEqual(output.count(MENU_TEXT), 1)

    def test_exit_does_not_execute_pending_operands(self):
        exit_code, output = run_app("5\n1\n2\n")

        self.assertEqual(exit_code, 0)
        self.assertNotIn("Primeiro número", output)
        self.assertNotIn(" + ", output)

    def test_end_of_input_terminates_gracefully(self):
        exit_code, output = run_app("")

        self.assertEqual(exit_code, 0)
        self.assertNotIn("Traceback", output)


class TestStandardStreams(unittest.TestCase):
    """A aplicação funciona apenas com a entrada e saída padrão."""

    def test_uses_standard_streams_by_default(self):
        original_stdin, original_stdout = sys.stdin, sys.stdout
        fake_stdout = io.StringIO()
        try:
            sys.stdin = io.StringIO("1\n2\n2\n5\n")
            sys.stdout = fake_stdout
            exit_code = run()
        finally:
            sys.stdin, sys.stdout = original_stdin, original_stdout

        self.assertEqual(exit_code, 0)
        self.assertIn("2 + 2 = 4", fake_stdout.getvalue())


if __name__ == "__main__":
    unittest.main()
