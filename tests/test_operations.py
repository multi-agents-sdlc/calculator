"""Testes unitários do motor de cálculo."""

import unittest

from calculator.operations import (
    DIVISION_BY_ZERO_MESSAGE,
    DivisionByZeroError,
    add,
    divide,
    multiply,
    subtract,
)
from calculator.console import format_number


class TestFourOperations(unittest.TestCase):
    """Confirma os resultados esperados das quatro operações."""

    def test_add(self):
        self.assertEqual(add(2, 3), 5)
        self.assertEqual(add(-2, 2), 0)
        self.assertEqual(add(1.5, 2.25), 3.75)

    def test_subtract(self):
        self.assertEqual(subtract(10, 4), 6)
        self.assertEqual(subtract(4, 10), -6)
        self.assertEqual(subtract(2.5, 0.5), 2.0)

    def test_multiply(self):
        self.assertEqual(multiply(6, 7), 42)
        self.assertEqual(multiply(-3, 3), -9)
        self.assertEqual(multiply(1.5, 2), 3.0)
        self.assertEqual(multiply(0, 1234), 0)

    def test_divide(self):
        self.assertEqual(divide(10, 2), 5)
        self.assertEqual(divide(7, 2), 3.5)
        self.assertEqual(divide(-9, 3), -3)
        self.assertEqual(divide(0, 5), 0)


class TestDivisionByZero(unittest.TestCase):
    """Confirma o tratamento controlado da divisão por zero."""

    def test_integer_divisor_zero_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError) as context:
            divide(5, 0)
        self.assertIn("zero", str(context.exception).lower())

    def test_float_divisor_zero_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0.0)

    def test_error_is_controlled_arithmetic_error(self):
        # Não deve propagar o ZeroDivisionError nativo sem contexto.
        with self.assertRaises(ArithmeticError):
            divide(1, 0)

    def test_error_message_is_clear_and_stable(self):
        self.assertEqual(DIVISION_BY_ZERO_MESSAGE, "Não é possível dividir por zero.")
        with self.assertRaises(DivisionByZeroError) as context:
            divide(1, 0)
        self.assertEqual(str(context.exception), DIVISION_BY_ZERO_MESSAGE)


class TestNumberFormatting(unittest.TestCase):
    """Confirma que os resultados são apresentados sem ruído."""

    def test_integral_floats_have_no_decimal_part(self):
        self.assertEqual(format_number(5.0), "5")
        self.assertEqual(format_number(0.0), "0")

    def test_fractional_values_keep_decimals(self):
        self.assertEqual(format_number(3.5), "3.5")
        self.assertEqual(format_number(-0.25), "-0.25")


if __name__ == "__main__":
    unittest.main()
