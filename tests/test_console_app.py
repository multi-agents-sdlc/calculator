"""Testes do fluxo de consola da calculadora.

O fluxo é exercitado com ``io.StringIO`` injetado no
:class:`console_app.ConsoleCalculator`: não há ``sleep``, não há serviços
externos e cada teste é independente da ordem de execução.
"""

import inspect
import io
import unittest

import calculator
import console_app
from console_app import END_OF_INPUT_MESSAGE, EXIT_MESSAGE, MENU_TITLE, ConsoleCalculator


def run_app(lines):
    """Corre a aplicação com a lista de linhas como entrada simulada.

    :returns: tuplo ``(exit_code, output)``.
    """
    scripted_input = io.StringIO("".join(f"{line}\n" for line in lines))
    output = io.StringIO()
    exit_code = ConsoleCalculator(
        input_stream=scripted_input,
        output_stream=output,
    ).run()
    return exit_code, output.getvalue()


class MenuTests(unittest.TestCase):
    def test_menu_lists_all_operations_and_exit(self):
        _, output = run_app(["0"])

        self.assertIn(MENU_TITLE, output)
        for label in ("Adição", "Subtração", "Multiplicação", "Divisão", "Sair"):
            self.assertIn(label, output)

    def test_menu_has_a_selector_for_each_option(self):
        _, output = run_app(["0"])

        for selector in ("1", "2", "3", "4", "0"):
            self.assertIn(f"  {selector} - ", output)


class SuccessfulOperationTests(unittest.TestCase):
    def assert_operation_result(self, choice, left, right, expected):
        exit_code, output = run_app([choice, left, right, "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn(f"Resultado: {expected}", output)
        # volta ao menu depois da operação
        self.assertEqual(output.count(MENU_TITLE), 2)

    def test_addition(self):
        self.assert_operation_result("1", "2", "3", "5")

    def test_subtraction(self):
        self.assert_operation_result("2", "10", "4", "6")

    def test_multiplication(self):
        self.assert_operation_result("3", "6", "7", "42")

    def test_division(self):
        self.assert_operation_result("4", "9", "3", "3")

    def test_division_with_decimal_result(self):
        self.assert_operation_result("4", "7", "2", "3.5")

    def test_multiple_operations_in_a_single_session(self):
        exit_code, output = run_app(
            ["1", "2", "3", "3", "4", "5", "4", "8", "2", "0"]
        )

        self.assertEqual(exit_code, 0)
        self.assertIn("Resultado: 5", output)   # 2 + 3
        self.assertIn("Resultado: 20", output)  # 4 * 5
        self.assertIn("Resultado: 4", output)   # 8 / 2
        self.assertEqual(output.count(MENU_TITLE), 4)


class DivisionByZeroTests(unittest.TestCase):
    def test_reports_error_and_stays_active(self):
        exit_code, output = run_app(["4", "9", "0", "1", "1", "1", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("divis", output.lower())
        self.assertIn("zero", output.lower())
        # nenhum resultado é calculado para a divisão inválida
        self.assertEqual(output.count("Resultado:"), 1)
        # a aplicação não terminou: continuou para a próxima operação
        self.assertIn("Resultado: 2", output)

    def test_error_message_mentions_clear_guidance(self):
        _, output = run_app(["4", "8", "0", "0"])

        self.assertIn("Erro:", output)
        self.assertNotIn("Resultado:", output)
        self.assertEqual(output.count(MENU_TITLE), 2)


class InvalidInputTests(unittest.TestCase):
    def test_non_numeric_operand_is_rejected_and_requested_again(self):
        exit_code, output = run_app(["1", "abc", "2", "3", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Entrada inválida", output)
        self.assertIn("Tente novamente", output)
        self.assertIn("Resultado: 5", output)

    def test_empty_operand_is_rejected(self):
        _, output = run_app(["2", "", "10", "3", "0"])

        self.assertIn("Entrada inválida", output)
        self.assertIn("Resultado: 7", output)

    def test_invalid_operand_on_second_number(self):
        _, output = run_app(["3", "5", "x", "5", "0"])

        self.assertIn("Entrada inválida", output)
        self.assertIn("Resultado: 25", output)

    def test_invalid_menu_option_informs_and_shows_menu_again(self):
        exit_code, output = run_app(["9", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Opção inválida", output)
        self.assertEqual(output.count(MENU_TITLE), 2)

    def test_text_menu_option_is_rejected(self):
        _, output = run_app(["abc", "0"])

        self.assertIn("Opção inválida", output)
        self.assertEqual(output.count(MENU_TITLE), 2)


class ExitTests(unittest.TestCase):
    def test_exit_option_terminates_without_running_operations(self):
        exit_code, output = run_app(["0"])

        self.assertEqual(exit_code, 0)
        self.assertIn(EXIT_MESSAGE, output)
        self.assertNotIn("Resultado:", output)

    def test_end_of_input_at_menu_terminates_cleanly(self):
        exit_code, output = run_app([])

        self.assertEqual(exit_code, 0)
        self.assertIn(END_OF_INPUT_MESSAGE, output)

    def test_end_of_input_during_operation_terminates_cleanly(self):
        exit_code, output = run_app(["1", "2"])

        self.assertEqual(exit_code, 0)
        self.assertIn(END_OF_INPUT_MESSAGE, output)
        self.assertNotIn("Resultado:", output)


class LocalOnlyTests(unittest.TestCase):
    """A aplicação não pode depender de rede, base de dados ou autenticação."""

    def test_modules_do_not_import_external_dependencies(self):
        forbidden = (
            "socket",
            "requests",
            "urllib",
            "http",
            "sqlite3",
            "psycopg",
            "boto3",
        )
        for module in (calculator, console_app):
            source = inspect.getsource(module)
            for name in forbidden:
                self.assertNotIn(
                    f"import {name}",
                    source,
                    f"{module.__name__} não deve depender de {name}",
                )

    def test_app_runs_with_injected_standard_streams_only(self):
        exit_code, output = run_app(["1", "1", "1", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Resultado: 2", output)


if __name__ == "__main__":  # pragma: no cover
    unittest.main()
