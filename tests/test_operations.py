import unittest

from calculator.errors import DivisionByZeroError
from calculator.operations import add, divide, multiply, subtract


class AdditionTests(unittest.TestCase):
    def test_positive_numbers(self):
        self.assertEqual(add(2, 3), 5)

    def test_negative_numbers(self):
        self.assertEqual(add(-2, -3), -5)


class SubtractionTests(unittest.TestCase):
    def test_subtraction(self):
        self.assertEqual(subtract(10, 4), 6)

    def test_result_can_be_negative(self):
        self.assertEqual(subtract(4, 10), -6)


class MultiplicationTests(unittest.TestCase):
    def test_multiplication(self):
        self.assertEqual(multiply(6, 7), 42)

    def test_multiplication_by_zero(self):
        self.assertEqual(multiply(6, 0), 0)


class DivisionTests(unittest.TestCase):
    def test_division(self):
        self.assertEqual(divide(9, 3), 3)

    def test_decimal_result(self):
        self.assertEqual(divide(1, 4), 0.25)

    def test_division_by_zero_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError) as context:
            divide(5, 0)

        self.assertIn("divisão por zero", str(context.exception))

    def test_division_by_negative_zero_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, -0.0)


if __name__ == "__main__":
    unittest.main()
