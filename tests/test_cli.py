"""Testes da interface de consola, com I/O simulado (sem terminal real)."""

from __future__ import annotations

import unittest

from calculator.cli import (
    EXIT_OK,
    MENU_PROMPT,
    CalculatorApp,
    build_menu,
)


class FakeConsole:
    """Dublê determinístico de ``input``/``print``."""

    def __init__(self, scripted_inputs) -> None:
        self._inputs = list(scripted_inputs)
        self.prompts = []
        self.outputs = []

    def read(self, prompt: str) -> str:
        self.prompts.append(prompt)
        if not self._inputs:
            raise EOFError
        return self._inputs.pop(0)

    def write(self, message: str) -> None:
        self.outputs.append(message)

    @property
    def text(self) -> str:
        return "\n".join(self.outputs)

    @property
    def menus_shown(self) -> int:
        return self.text.count("=== Calculadora ===")


def run_app(scripted_inputs):
    console = FakeConsole(scripted_inputs)
    exit_code = CalculatorApp(read_input=console.read, write_output=console.write).run()
    return console, exit_code


class MenuTests(unittest.TestCase):
    def test_menu_lists_all_operations_and_exit(self) -> None:
        menu = build_menu()
        self.assertIn("Adição", menu)
        self.assertIn("Subtração", menu)
        self.assertIn("Multiplicação", menu)
        self.assertIn("Divisão", menu)
        self.assertIn("Sair", menu)

    def test_menu_is_presented_on_startup(self) -> None:
        console, exit_code = run_app(["0"])
        self.assertEqual(exit_code, EXIT_OK)
        self.assertEqual(console.menus_shown, 1)
        self.assertIn("Adição", console.outputs[0])

    def test_menu_is_redisplayed_after_operation(self) -> None:
        console, _ = run_app(["1", "1", "1", "0"])
        self.assertGreaterEqual(console.menus_shown, 2)

    def test_invalid_option_reports_error_and_shows_menu_again(self) -> None:
        console, exit_code = run_app(["9", "0"])
        self.assertEqual(exit_code, EXIT_OK)
        self.assertIn("Opção inválida", console.text)
        self.assertGreaterEqual(console.menus_shown, 2)

    def test_empty_option_is_reported_as_invalid(self) -> None:
        console, _ = run_app(["", "0"])
        self.assertIn("Opção inválida", console.text)

    def test_uses_menu_prompt_for_choice(self) -> None:
        console, _ = run_app(["0"])
        self.assertEqual(console.prompts[0], MENU_PROMPT)


class OperationFlowTests(unittest.TestCase):
    def test_addition_flow(self) -> None:
        console, exit_code = run_app(["1", "2", "3", "0"])
        self.assertEqual(exit_code, EXIT_OK)
        self.assertIn("Resultado (adição): 5", console.text)

    def test_subtraction_flow(self) -> None:
        console, _ = run_app(["2", "10", "4", "0"])
        self.assertIn("Resultado (subtração): 6", console.text)

    def test_multiplication_flow(self) -> None:
        console, _ = run_app(["3", "6", "7", "0"])
        self.assertIn("Resultado (multiplicação): 42", console.text)

    def test_division_flow(self) -> None:
        console, _ = run_app(["4", "10", "4", "0"])
        self.assertIn("Resultado (divisão): 2.5", console.text)

    def test_accepts_decimal_inputs_with_comma_separator(self) -> None:
        console, _ = run_app(["1", "1,5", "2,5", "0"])
        self.assertIn("Resultado (adição): 4", console.text)

    def test_returns_to_menu_after_each_operation(self) -> None:
        console, _ = run_app(["1", "1", "1", "3", "2", "3", "0"])
        self.assertIn("Resultado (adição): 2", console.text)
        self.assertIn("Resultado (multiplicação): 6", console.text)
        self.assertGreaterEqual(console.menus_shown, 3)


class DivisionByZeroTests(unittest.TestCase):
    def test_division_by_zero_shows_clear_error(self) -> None:
        console, exit_code = run_app(["4", "8", "0", "0"])
        self.assertEqual(exit_code, EXIT_OK)
        self.assertIn("Erro", console.text)
        self.assertIn("zero", console.text)
        self.assertNotIn("Resultado", console.text)

    def test_application_stays_active_after_division_by_zero(self) -> None:
        console, _ = run_app(["4", "8", "0", "1", "2", "2", "0"])
        self.assertIn("zero", console.text)
        self.assertIn("Resultado (adição): 4", console.text)


class InvalidOperandTests(unittest.TestCase):
    def test_non_numeric_operand_is_rejected_and_re_requested(self) -> None:
        console, _ = run_app(["1", "abc", "2", "3", "0"])
        self.assertIn("Entrada inválida", console.text)
        self.assertIn("abc", console.text)
        # Depois da rejeição, 2 + 3 é calculado normalmente.
        self.assertIn("Resultado (adição): 5", console.text)

    def test_invalid_second_operand_is_rejected(self) -> None:
        console, _ = run_app(["2", "10", "xx", "4", "0"])
        self.assertIn("Entrada inválida", console.text)
        self.assertIn("Resultado (subtração): 6", console.text)

    def test_empty_operand_is_rejected(self) -> None:
        console, _ = run_app(["3", "   ", "2", "3", "0"])
        self.assertIn("Entrada inválida", console.text)
        self.assertIn("Resultado (multiplicação): 6", console.text)


class ExitTests(unittest.TestCase):
    def test_exit_option_terminates_without_error(self) -> None:
        console, exit_code = run_app(["0"])
        self.assertEqual(exit_code, EXIT_OK)
        self.assertEqual(len(console.prompts), 1)
        self.assertIn("Até breve", console.text)

    def test_exit_does_not_run_pending_operation(self) -> None:
        console, exit_code = run_app(["1", "5", "5", "0"])
        self.assertEqual(exit_code, EXIT_OK)
        self.assertIn("Resultado (adição): 10", console.text)
        self.assertNotIn("Entrada inválida", console.text)

    def test_end_of_input_terminates_gracefully(self) -> None:
        console, exit_code = run_app(["1"])
        self.assertEqual(exit_code, EXIT_OK)
        self.assertEqual(console.menus_shown, 1)


if __name__ == "__main__":  # pragma: no cover
    unittest.main()
