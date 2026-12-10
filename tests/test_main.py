import io
import unittest
from contextlib import redirect_stdout

import main as app


def run_app(lines):
    """Corre ``main()`` com input simulado e devolve (código de saída, output)."""
    remaining = list(lines)
    outputs = []

    def fake_input(_prompt=""):
        if not remaining:
            raise EOFError("fim de input")
        return remaining.pop(0)

    exit_code = app.main(input_fn=fake_input, output_fn=outputs.append)
    return exit_code, "\n".join(outputs)


class MenuPresentationTests(unittest.TestCase):
    def test_menu_lists_every_supported_option(self):
        exit_code, output = run_app(["0"])

        self.assertEqual(exit_code, 0)
        for fragment in (
            "1 - Adição",
            "2 - Subtração",
            "3 - Multiplicação",
            "4 - Divisão",
            "0 - Sair",
        ):
            self.assertIn(fragment, output)

    def test_option_zero_exits_with_code_zero_and_without_errors(self):
        exit_code, output = run_app(["0"])

        self.assertEqual(exit_code, 0)
        self.assertNotIn("Erro", output)
        self.assertNotIn("Traceback", output)


class OperationFlowTests(unittest.TestCase):
    def test_addition_returns_to_menu_after_operation(self):
        exit_code, output = run_app(["1", "2", "3", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Resultado (Adição): 5", output)
        # O menu é reapresentado depois da operação.
        self.assertGreaterEqual(output.count("0 - Sair"), 2)

    def test_subtraction(self):
        _exit_code, output = run_app(["2", "10", "4", "0"])

        self.assertIn("Resultado (Subtração): 6", output)

    def test_multiplication(self):
        _exit_code, output = run_app(["3", "6", "7", "0"])

        self.assertIn("Resultado (Multiplicação): 42", output)

    def test_division(self):
        _exit_code, output = run_app(["4", "9", "3", "0"])

        self.assertIn("Resultado (Divisão): 3", output)

    def test_consecutive_operations_do_not_share_state(self):
        _exit_code, output = run_app(["1", "2", "3", "3", "6", "7", "0"])

        self.assertIn("Resultado (Adição): 5", output)
        self.assertIn("Resultado (Multiplicação): 42", output)
        self.assertNotIn("Resultado (Multiplicação): 47", output)


class ErrorHandlingTests(unittest.TestCase):
    def test_division_by_zero_shows_error_and_keeps_running(self):
        exit_code, output = run_app(["4", "5", "0", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("divisão por zero não é permitida", output)
        self.assertNotIn("Traceback", output)

    def test_invalid_menu_option_is_reported_and_reprompted(self):
        exit_code, output = run_app(["abc", "9", "0"])

        self.assertEqual(exit_code, 0)
        self.assertEqual(output.count("opção inválida"), 2)
        self.assertNotIn("Traceback", output)

    def test_invalid_operand_is_reported_and_reprompted(self):
        exit_code, output = run_app(["1", "abc", "2", "3", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("não é um número válido", output)
        self.assertIn("Resultado (Adição): 5", output)

    def test_end_of_input_exits_without_traceback(self):
        exit_code, output = run_app([])

        self.assertEqual(exit_code, 0)
        self.assertNotIn("Traceback", output)


class ImportSafetyTests(unittest.TestCase):
    def test_importing_main_runs_no_interaction(self):
        buffer = io.StringIO()
        with redirect_stdout(buffer):
            import importlib

            reloaded = importlib.reload(app)

        self.assertEqual(buffer.getvalue(), "")
        self.assertTrue(callable(reloaded.main))


if __name__ == "__main__":
    unittest.main()
