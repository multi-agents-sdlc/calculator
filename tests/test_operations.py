"""Testes unitários das operações aritméticas (sem consola)."""

import unittest

from calculator.errors import DivisionByZeroError
from calculator.operations import OPERATIONS_BY_KEY, OPTION_KEYS, add, divide, multiply, subtract


class ArithmeticTest(unittest.TestCase):
    def test_addition(self):
        self.assertEqual(add(2, 3), 5)
        self.assertEqual(add(-2.5, 1), -1.5)

    def test_subtraction(self):
        self.assertEqual(subtract(9, 4), 5)
        self.assertEqual(subtract(4, 9), -5)

    def test_multiplication(self):
        self.assertEqual(multiply(6, 7), 42)
        self.assertEqual(multiply(1.5, 2), 3.0)

    def test_division(self):
        self.assertEqual(divide(7, 2), 3.5)
        self.assertEqual(divide(8, 2), 4.0)

    def test_division_by_zero_raises_clear_error(self):
        with self.assertRaises(DivisionByZeroError) as context:
            divide(10, 0)

        message = str(context.exception)
        self.assertIn("zero", message.lower())
        self.assertIn("divisor", message.lower())

    def test_division_by_float_zero_raises(self):
        with self.assertRaises(DivisionByZeroError):
            divide(10, 0.0)


class OperationsRegistryTest(unittest.TestCase):
    def test_menu_exposes_all_required_options(self):
        labels = [operation.label for operation in OPERATIONS_BY_KEY.values()]
        self.assertEqual(
            labels, ["Adição", "Subtração", "Multiplicação", "Divisão"]
        )
        self.assertEqual(OPTION_KEYS, ("1", "2", "3", "4", "5"))

    def test_division_uses_specific_operand_labels(self):
        division = OPERATIONS_BY_KEY["4"]
        self.assertEqual(division.first_operand_label, "dividendo")
        self.assertEqual(division.second_operand_label, "divisor")


if __name__ == "__main__":
    unittest.main()
