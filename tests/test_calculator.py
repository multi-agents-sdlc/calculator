"""Testes unitários do motor de cálculo (funções puras, sem I/O)."""

import unittest

from calculator import (
    CalculatorError,
    DivisionByZeroError,
    InvalidOperandError,
    add,
    divide,
    format_number,
    multiply,
    parse_number,
    subtract,
)


class AdditionTests(unittest.TestCase):
    def test_adds_positive_integers(self):
        self.assertEqual(add(2, 3), 5)

    def test_adds_negative_numbers(self):
        self.assertEqual(add(-7, 2), -5)

    def test_adds_decimals(self):
        self.assertAlmostEqual(add(1.5, 2.25), 3.75)

    def test_adds_zero_as_neutral_element(self):
        self.assertEqual(add(0, 0), 0)
        self.assertEqual(add(42, 0), 42)


class SubtractionTests(unittest.TestCase):
    def test_subtracts_positive_integers(self):
        self.assertEqual(subtract(10, 4), 6)

    def test_subtraction_can_be_negative(self):
        self.assertEqual(subtract(4, 10), -6)

    def test_subtracts_decimals(self):
        self.assertAlmostEqual(subtract(2.5, 0.5), 2.0)


class MultiplicationTests(unittest.TestCase):
    def test_multiplies_positive_integers(self):
        self.assertEqual(multiply(6, 7), 42)

    def test_multiplying_by_zero_is_zero(self):
        self.assertEqual(multiply(123, 0), 0)

    def test_multiplies_negative_numbers(self):
        self.assertEqual(multiply(-3, 4), -12)


class DivisionTests(unittest.TestCase):
    def test_divides_exactly(self):
        self.assertEqual(divide(8, 2), 4.0)

    def test_divides_with_decimal_result(self):
        self.assertAlmostEqual(divide(7, 2), 3.5)

    def test_divides_negative_numbers(self):
        self.assertEqual(divide(-9, 3), -3.0)

    def test_division_by_zero_raises_controlled_error(self):
        with self.assertRaises(DivisionByZeroError) as raised:
            divide(9, 0)
        self.assertIn("zero", str(raised.exception))

    def test_division_by_zero_float_raises_controlled_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(1.5, 0.0)

    def test_division_error_is_calculator_error(self):
        self.assertTrue(issubclass(DivisionByZeroError, CalculatorError))
        self.assertTrue(issubclass(CalculatorError, ValueError))


class OperandValidationTests(unittest.TestCase):
    def test_non_numeric_operand_is_rejected(self):
        with self.assertRaises(InvalidOperandError):
            add("a", 1)

    def test_none_operand_is_rejected(self):
        with self.assertRaises(InvalidOperandError):
            subtract(1, None)

    def test_boolean_is_not_accepted_as_number(self):
        with self.assertRaises(InvalidOperandError):
            multiply(True, 2)

    def test_infinite_operand_is_rejected(self):
        with self.assertRaises(InvalidOperandError):
            divide(float("inf"), 2)


class ParseNumberTests(unittest.TestCase):
    def test_parses_integer(self):
        value = parse_number("42")
        self.assertEqual(value, 42)
        self.assertIsInstance(value, int)

    def test_parses_negative_decimal(self):
        self.assertAlmostEqual(parse_number("-3.5"), -3.5)

    def test_ignores_surrounding_whitespace(self):
        self.assertEqual(parse_number("  7  "), 7)

    def test_parses_scientific_notation(self):
        self.assertEqual(parse_number("1e3"), 1000.0)

    def test_rejects_empty_input(self):
        with self.assertRaises(InvalidOperandError):
            parse_number("")

    def test_rejects_text(self):
        with self.assertRaises(InvalidOperandError):
            parse_number("abc")

    def test_rejects_nan(self):
        with self.assertRaises(InvalidOperandError):
            parse_number("nan")


class FormatNumberTests(unittest.TestCase):
    def test_formats_integer(self):
        self.assertEqual(format_number(5), "5")

    def test_strips_trailing_zero_of_integral_float(self):
        self.assertEqual(format_number(4.0), "4")

    def test_formats_decimal(self):
        self.assertEqual(format_number(3.5), "3.5")


if __name__ == "__main__":  # pragma: no cover
    unittest.main()
