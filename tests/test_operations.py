"""Testes das operações aritméticas (camada de domínio, sem consola)."""

import unittest

from calculator.operations import (
    OPERATIONS,
    SUPPORTED_OPERATORS,
    CalculatorError,
    add,
    calculate,
    divide,
    multiply,
    subtract,
)


class SupportedOperatorsTests(unittest.TestCase):
    def test_supports_addition_subtraction_multiplication_and_division(self):
        self.assertEqual(SUPPORTED_OPERATORS, ("+", "-", "*", "/"))
        self.assertEqual(set(OPERATIONS), {"+", "-", "*", "/"})


class ArithmeticTests(unittest.TestCase):
    def test_add(self):
        self.assertEqual(add(2, 3), 5)
        self.assertEqual(add(-2, 3), 1)

    def test_subtract(self):
        self.assertEqual(subtract(7, 4), 3)
        self.assertEqual(subtract(4, 7), -3)

    def test_multiply(self):
        self.assertEqual(multiply(6, 7), 42)
        self.assertEqual(multiply(1.5, 2), 3)

    def test_divide_keeps_decimal_part(self):
        self.assertEqual(divide(7, 2), 3.5)

    def test_divide_by_zero_raises_domain_error(self):
        with self.assertRaises(CalculatorError) as context:
            divide(1, 0)
        self.assertIn("divisão por zero", str(context.exception))


class CalculateTests(unittest.TestCase):
    def test_dispatches_each_supported_operator(self):
        self.assertEqual(calculate("+", 2, 3), 5)
        self.assertEqual(calculate("-", 2, 3), -1)
        self.assertEqual(calculate("*", 2, 3), 6)
        self.assertEqual(calculate("/", 3, 2), 1.5)

    def test_unsupported_operator_lists_supported_operators(self):
        with self.assertRaises(CalculatorError) as context:
            calculate("%", 2, 3)
        message = str(context.exception)
        self.assertIn("não suportado", message)
        self.assertIn("+, -, *, /", message)

    def test_unsupported_operator_does_not_leak_key_error(self):
        with self.assertRaises(CalculatorError) as context:
            calculate("%", 2, 3)
        self.assertIsNone(context.exception.__cause__)


if __name__ == "__main__":
    unittest.main()
