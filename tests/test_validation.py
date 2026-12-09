"""Testes de validação de operandos e de seleção de operação."""

from __future__ import annotations

import unittest
from decimal import Decimal

from calculator import Operation
from calculator.errors import InvalidOperandError, InvalidOperatorError
from calculator.validation import parse_operand, parse_operation


class ParseOperandTests(unittest.TestCase):
    def test_accepts_integer_operand(self) -> None:
        self.assertEqual(parse_operand("42"), Decimal("42"))

    def test_accepts_decimal_and_negative_operand(self) -> None:
        self.assertEqual(parse_operand("3.5"), Decimal("3.5"))
        self.assertEqual(parse_operand("-7"), Decimal("-7"))

    def test_accepts_operand_with_surrounding_spaces(self) -> None:
        self.assertEqual(parse_operand("  12.25  "), Decimal("12.25"))

    def test_rejects_non_numeric_operand(self) -> None:
        with self.assertRaises(InvalidOperandError) as context:
            parse_operand("abc")
        message = str(context.exception)
        self.assertIn("não é um número", message)
        self.assertIn("abc", message)

    def test_rejects_empty_operand(self) -> None:
        for raw in ("", "   ", None):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOperandError):
                    parse_operand(raw)

    def test_rejects_non_finite_operand(self) -> None:
        for raw in ("NaN", "Infinity", "-Infinity"):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOperandError):
                    parse_operand(raw)

    def test_rejection_message_is_understandable(self) -> None:
        with self.assertRaises(InvalidOperandError) as context:
            parse_operand("dois")
        self.assertIn("valor numérico", str(context.exception))


class ParseOperationTests(unittest.TestCase):
    def test_accepts_menu_numbers_for_supported_operations(self) -> None:
        self.assertIs(parse_operation("1"), Operation.ADD)
        self.assertIs(parse_operation("2"), Operation.SUBTRACT)
        self.assertIs(parse_operation("3"), Operation.MULTIPLY)
        self.assertIs(parse_operation("4"), Operation.DIVIDE)

    def test_accepts_symbols_for_supported_operations(self) -> None:
        self.assertIs(parse_operation("+"), Operation.ADD)
        self.assertIs(parse_operation("-"), Operation.SUBTRACT)
        self.assertIs(parse_operation("*"), Operation.MULTIPLY)
        self.assertIs(parse_operation("/"), Operation.DIVIDE)

    def test_accepts_choice_with_surrounding_spaces(self) -> None:
        self.assertIs(parse_operation("  3 "), Operation.MULTIPLY)

    def test_menu_number_five_means_exit(self) -> None:
        self.assertIsNone(parse_operation("5"))
        self.assertIsNone(parse_operation("sair"))

    def test_rejects_unsupported_operator(self) -> None:
        for raw in ("%", "^", "//", "0", "6", "abc"):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOperatorError) as context:
                    parse_operation(raw)
                self.assertIn("Opção inválida", str(context.exception))

    def test_rejects_empty_choice(self) -> None:
        for raw in ("", "   ", None):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOperatorError):
                    parse_operation(raw)

    def test_rejection_message_lists_valid_options(self) -> None:
        with self.assertRaises(InvalidOperatorError) as context:
            parse_operation("9")
        message = str(context.exception)
        for fragment in ("adição", "subtração", "multiplicação", "divisão", "sair"):
            self.assertIn(fragment, message)


class OperationLabelTests(unittest.TestCase):
    def test_operation_symbols_and_labels(self) -> None:
        self.assertEqual(Operation.ADD.symbol, "+")
        self.assertEqual(Operation.SUBTRACT.symbol, "-")
        self.assertEqual(Operation.MULTIPLY.symbol, "*")
        self.assertEqual(Operation.DIVIDE.symbol, "/")
        self.assertEqual(Operation.DIVIDE.label, "divisão")


if __name__ == "__main__":
    unittest.main()
