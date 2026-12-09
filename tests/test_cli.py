"""Testes do ciclo de consola: menu, entradas inválidas, cálculo e saída."""

from __future__ import annotations

import unittest
from typing import List, Tuple

from calculator.cli import (
    MENU_HEADER,
    PROMPT_FIRST_OPERAND,
    CalculatorApp,
)


class ScriptedInput:
    """Simula a entrada padrão com uma sequência pré-definida de linhas."""

    def __init__(self, values: List[str]) -> None:
        self._values = list(values)
        self.prompts: List[str] = []

    def __call__(self, prompt: str = "") -> str:
        self.prompts.append(prompt)
        if not self._values:
            raise EOFError("sem mais entrada")
        return self._values.pop(0)


class RecordingOutput:
    """Simula a saída padrão, guardando as linhas escritas."""

    def __init__(self) -> None:
        self.lines: List[str] = []

    def __call__(self, message: str = "") -> None:
        self.lines.append(message)

    @property
    def text(self) -> str:
        return "\n".join(self.lines)


def run_app(values: List[str]) -> Tuple[int, str, ScriptedInput, RecordingOutput]:
    reader = ScriptedInput(values)
    writer = RecordingOutput()
    exit_code = CalculatorApp(read_input=reader, write_output=writer).run()
    return exit_code, writer.text, reader, writer


class MenuTests(unittest.TestCase):
    def test_menu_lists_all_operations_and_exit(self) -> None:
        _, text, _, _ = run_app(["5"])
        self.assertIn(MENU_HEADER, text)
        for fragment in ("Adição", "Subtração", "Multiplicação", "Divisão", "Sair"):
            self.assertIn(fragment, text)

    def test_exit_option_terminates_without_computing(self) -> None:
        exit_code, text, _, _ = run_app(["5"])
        self.assertEqual(exit_code, 0)
        self.assertNotIn("=", text)
        self.assertIn("A sair", text)

    def test_exit_keyword_is_accepted(self) -> None:
        exit_code, text, _, _ = run_app(["sair"])
        self.assertEqual(exit_code, 0)
        self.assertIn("A sair", text)

    def test_end_of_input_terminates_gracefully(self) -> None:
        exit_code, text, _, _ = run_app([])
        self.assertEqual(exit_code, 0)
        self.assertIn("Entrada terminada", text)


class CalculationThroughMenuTests(unittest.TestCase):
    def test_addition_from_menu(self) -> None:
        _, text, _, _ = run_app(["1", "2", "3", "5"])
        self.assertIn("2 + 3 = 5", text)
        self.assertEqual(text.count(MENU_HEADER), 2)

    def test_subtraction_from_menu(self) -> None:
        _, text, _, _ = run_app(["2", "10", "4", "5"])
        self.assertIn("10 - 4 = 6", text)

    def test_multiplication_from_menu(self) -> None:
        _, text, _, _ = run_app(["3", "7", "6", "5"])
        self.assertIn("7 * 6 = 42", text)

    def test_division_from_menu(self) -> None:
        _, text, _, _ = run_app(["4", "9", "4", "5"])
        self.assertIn("9 / 4 = 2.25", text)

    def test_operation_symbol_is_accepted_as_choice(self) -> None:
        _, text, _, _ = run_app(["+", "2", "3", "5"])
        self.assertIn("2 + 3 = 5", text)

    def test_decimal_operands_are_supported(self) -> None:
        _, text, _, _ = run_app(["1", "0.1", "0.2", "5"])
        self.assertIn("0.1 + 0.2 = 0.3", text)


class DivisionByZeroTests(unittest.TestCase):
    def test_division_by_zero_shows_error_and_returns_to_menu(self) -> None:
        exit_code, text, _, _ = run_app(["4", "1", "0", "5"])
        self.assertEqual(exit_code, 0)
        self.assertIn("dividir por zero", text)
        self.assertNotIn("= ", text)
        # Menu apresentado antes da operação e novamente após o erro.
        self.assertEqual(text.count(MENU_HEADER), 2)

    def test_application_stays_alive_after_division_by_zero(self) -> None:
        _, text, _, _ = run_app(["4", "1", "0", "1", "1", "1", "5"])
        self.assertIn("dividir por zero", text)
        self.assertIn("1 + 1 = 2", text)


class InvalidInputTests(unittest.TestCase):
    def test_non_numeric_operand_is_rejected_and_requested_again(self) -> None:
        exit_code, text, reader, _ = run_app(["1", "abc", "2", "3", "5"])
        self.assertEqual(exit_code, 0)
        self.assertIn("não é um número", text)
        self.assertIn("2 + 3 = 5", text)
        self.assertEqual(reader.prompts.count(PROMPT_FIRST_OPERAND), 2)

    def test_empty_operand_is_rejected(self) -> None:
        _, text, _, _ = run_app(["3", "", "4", "5", "5"])
        self.assertIn("não pode estar vazio", text)
        self.assertIn("4 * 5 = 20", text)

    def test_invalid_option_is_reported_and_menu_reappears(self) -> None:
        exit_code, text, _, _ = run_app(["9", "5"])
        self.assertEqual(exit_code, 0)
        self.assertIn("Opção inválida", text)
        self.assertEqual(text.count(MENU_HEADER), 2)

    def test_invalid_option_does_not_execute_operation(self) -> None:
        _, text, _, _ = run_app(["%", "5"])
        self.assertNotIn("=", text)


if __name__ == "__main__":
    unittest.main()
