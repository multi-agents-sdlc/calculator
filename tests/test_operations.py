"""Testes do domínio: cálculo das quatro operações e formatação do resultado."""

import unittest

from calculator.errors import DivisionByZeroError
from calculator.operations import Operation, apply, format_number


class ApplyTest(unittest.TestCase):
    def test_addition(self):
        self.assertEqual(apply(Operation.ADDITION, 2, 3), 5)

    def test_subtraction(self):
        self.assertEqual(apply(Operation.SUBTRACTION, 2, 3), -1)

    def test_multiplication(self):
        self.assertEqual(apply(Operation.MULTIPLICATION, 4, 2.5), 10)

    def test_division(self):
        self.assertEqual(apply(Operation.DIVISION, 7, 2), 3.5)

    def test_division_by_zero_is_rejected_with_clear_error(self):
        with self.assertRaises(DivisionByZeroError) as ctx:
            apply(Operation.DIVISION, 8, 0)
        self.assertIn("dividir por zero", str(ctx.exception))

    def test_division_by_negative_zero_is_rejected(self):
        with self.assertRaises(DivisionByZeroError):
            apply(Operation.DIVISION, 8, -0.0)

    def test_dividing_zero_is_allowed(self):
        self.assertEqual(apply(Operation.DIVISION, 0, 4), 0)


class FormatNumberTest(unittest.TestCase):
    def test_integers_are_shown_without_decimals(self):
        self.assertEqual(format_number(5.0), "5")

    def test_negative_integers(self):
        self.assertEqual(format_number(-3.0), "-3")

    def test_float_noise_is_removed(self):
        self.assertEqual(format_number(0.1 + 0.2), "0.3")

    def test_repeating_decimal_is_truncated(self):
        self.assertEqual(format_number(1 / 3), "0.3333333333")

    def test_rejects_non_numeric_values(self):
        with self.assertRaises(TypeError):
            format_number("5")  # type: ignore[arg-type]


if __name__ == "__main__":
    unittest.main()
