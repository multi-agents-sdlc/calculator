"""Testes unitários da divisão.

Cobrem os critérios de aceitação da subtask:
- quociente entre dois números (inteiros e flutuantes);
- mensagem de erro quando o divisor é zero;
- mensagem de erro para entradas vazias ou não numéricas.
"""

from __future__ import annotations

import math
import unittest

from calculator import (
    DIVISION_BY_ZERO_MESSAGE,
    DivisionByZeroError,
    InvalidInputError,
    divide,
    safe_divide,
    to_number,
)


class DivideSuccessTest(unittest.TestCase):
    def test_divides_two_integers(self) -> None:
        self.assertEqual(divide(10, 2), 5)
        self.assertIsInstance(divide(10, 2), float)

    def test_divides_integers_with_remainder(self) -> None:
        self.assertAlmostEqual(divide(7, 2), 3.5)

    def test_divides_two_floats(self) -> None:
        self.assertAlmostEqual(divide(1.5, 0.5), 3.0)

    def test_divides_mixed_int_and_float(self) -> None:
        self.assertAlmostEqual(divide(3, 1.5), 2.0)

    def test_divides_negative_numbers(self) -> None:
        self.assertAlmostEqual(divide(-9, 3), -3.0)
        self.assertAlmostEqual(divide(9, -3), -3.0)
        self.assertAlmostEqual(divide(-9, -3), 3.0)

    def test_divides_zero_dividend(self) -> None:
        self.assertEqual(divide(0, 5), 0.0)

    def test_accepts_numeric_strings(self) -> None:
        self.assertAlmostEqual(divide("10", "4"), 2.5)
        self.assertAlmostEqual(divide(" 8.5 ", "2"), 4.25)

    def test_result_matches_float_division(self) -> None:
        self.assertEqual(divide(1, 3), 1 / 3)


class DivideByZeroTest(unittest.TestCase):
    def test_raises_when_divisor_is_zero(self) -> None:
        with self.assertRaises(DivisionByZeroError) as context:
            divide(5, 0)
        self.assertEqual(str(context.exception), DIVISION_BY_ZERO_MESSAGE)

    def test_raises_when_divisor_is_zero_float(self) -> None:
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0.0)

    def test_raises_when_divisor_string_is_zero(self) -> None:
        with self.assertRaises(DivisionByZeroError):
            divide("5", "0")

    def test_raises_when_dividend_is_also_zero(self) -> None:
        with self.assertRaises(DivisionByZeroError):
            divide(0, 0)

    def test_safe_divide_returns_error_message(self) -> None:
        self.assertEqual(safe_divide(5, 0), DIVISION_BY_ZERO_MESSAGE)


class DivideInvalidInputTest(unittest.TestCase):
    def test_rejects_empty_string(self) -> None:
        with self.assertRaises(InvalidInputError) as context:
            divide("", 2)
        self.assertIn("vazio", context.exception.message)

    def test_rejects_whitespace_only_string(self) -> None:
        with self.assertRaises(InvalidInputError):
            divide(2, "   ")

    def test_rejects_non_numeric_string(self) -> None:
        with self.assertRaises(InvalidInputError) as context:
            divide("abc", 2)
        self.assertIn("não numérico", context.exception.message)

    def test_rejects_non_numeric_divisor(self) -> None:
        with self.assertRaises(InvalidInputError):
            divide(10, "dez")

    def test_rejects_none(self) -> None:
        with self.assertRaises(InvalidInputError):
            divide(None, 2)
        with self.assertRaises(InvalidInputError):
            divide(2, None)

    def test_rejects_bool(self) -> None:
        with self.assertRaises(InvalidInputError):
            divide(True, 2)

    def test_rejects_nan_and_infinity(self) -> None:
        with self.assertRaises(InvalidInputError):
            divide(math.nan, 2)
        with self.assertRaises(InvalidInputError):
            divide(2, math.inf)
        with self.assertRaises(InvalidInputError):
            divide("nan", "2")

    def test_safe_divide_returns_message_instead_of_raising(self) -> None:
        message = safe_divide("", 2)
        self.assertIsInstance(message, str)
        self.assertTrue(message.startswith("Erro:"))

        missing_argument = safe_divide(None, None)
        self.assertIsInstance(missing_argument, str)
        self.assertTrue(missing_argument.startswith("Erro:"))


class ToNumberTest(unittest.TestCase):
    def test_converts_int(self) -> None:
        self.assertEqual(to_number(4), 4.0)
        self.assertIsInstance(to_number(4), float)

    def test_converts_float(self) -> None:
        self.assertEqual(to_number(4.5), 4.5)

    def test_converts_numeric_string(self) -> None:
        self.assertEqual(to_number(" 42 "), 42.0)

    def test_rejects_empty_value(self) -> None:
        with self.assertRaises(InvalidInputError):
            to_number("")


if __name__ == "__main__":
    unittest.main()
