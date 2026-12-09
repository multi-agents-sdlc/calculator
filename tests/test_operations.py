"""Testes das operações aritméticas e da formatação de resultados."""

from __future__ import annotations

import unittest
from decimal import Decimal

from calculator.errors import DivisionByZeroError
from calculator.operations import calculate, format_number
from calculator.validation import Operation


class CalculateTests(unittest.TestCase):
    def test_addition(self) -> None:
        self.assertEqual(calculate(Operation.ADD, Decimal("2"), Decimal("3")), Decimal("5"))

    def test_subtraction(self) -> None:
        self.assertEqual(calculate(Operation.SUBTRACT, Decimal("10"), Decimal("4")), Decimal("6"))

    def test_multiplication(self) -> None:
        self.assertEqual(calculate(Operation.MULTIPLY, Decimal("7"), Decimal("6")), Decimal("42"))

    def test_division(self) -> None:
        self.assertEqual(calculate(Operation.DIVIDE, Decimal("9"), Decimal("4")), Decimal("2.25"))

    def test_division_by_zero_is_rejected(self) -> None:
        with self.assertRaises(DivisionByZeroError) as context:
            calculate(Operation.DIVIDE, Decimal("1"), Decimal("0"))
        self.assertIn("zero", str(context.exception))

    def test_decimal_arithmetic_avoids_float_artifacts(self) -> None:
        result = calculate(Operation.ADD, Decimal("0.1"), Decimal("0.2"))
        self.assertEqual(format_number(result), "0.3")

    def test_unsupported_operation_raises_value_error(self) -> None:
        with self.assertRaises(ValueError):
            calculate("+", Decimal("1"), Decimal("1"))  # type: ignore[arg-type]


class FormatNumberTests(unittest.TestCase):
    def test_integer_result_has_no_decimal_part(self) -> None:
        self.assertEqual(format_number(Decimal("10")), "10")

    def test_trailing_zeros_are_removed(self) -> None:
        self.assertEqual(format_number(Decimal("10.500")), "10.5")

    def test_zero_is_rendered_once(self) -> None:
        self.assertEqual(format_number(Decimal("0")), "0")
        self.assertEqual(format_number(Decimal("-0")), "0")

    def test_negative_result_keeps_sign(self) -> None:
        self.assertEqual(format_number(Decimal("-2.5")), "-2.5")

    def test_large_value_uses_plain_notation(self) -> None:
        self.assertEqual(
            format_number(Decimal("1E+30")),
            "1000000000000000000000000000000",
        )


if __name__ == "__main__":
    unittest.main()
