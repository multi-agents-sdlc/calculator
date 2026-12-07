"""Testes unitários da função ``square_root`` (subtask: raiz quadrada)."""

from __future__ import annotations

import math
import unittest

from calculator import CalculatorError, DomainError, square_root


class SquareRootPositiveNumbersTest(unittest.TestCase):
    """Critério de aceitação: dado um número positivo, devolver a raiz quadrada."""

    def test_perfect_squares_return_integers_as_floats(self) -> None:
        for value, expected in ((1, 1.0), (4, 2.0), (9, 3.0), (144, 12.0), (1_000_000, 1000.0)):
            with self.subTest(value=value):
                self.assertEqual(square_root(value), expected)

    def test_irrational_result_matches_math_sqrt(self) -> None:
        for value in (2, 3, 5, 7, 10, 99):
            with self.subTest(value=value):
                self.assertAlmostEqual(square_root(value), math.sqrt(value), places=12)

    def test_floats_are_supported(self) -> None:
        self.assertAlmostEqual(square_root(2.25), 1.5, places=12)
        self.assertAlmostEqual(square_root(0.25), 0.5, places=12)
        self.assertAlmostEqual(square_root(6.25), 2.5, places=12)

    def test_numeric_strings_are_accepted(self) -> None:
        self.assertEqual(square_root("81"), 9.0)
        self.assertAlmostEqual(square_root("  2.25  "), 1.5, places=12)
        self.assertAlmostEqual(square_root("1e4"), 100.0, places=12)

    def test_small_and_large_positive_numbers(self) -> None:
        self.assertAlmostEqual(square_root(1e-10), 1e-5, places=15)
        self.assertAlmostEqual(square_root(1e12), 1e6, places=6)

    def test_result_is_always_float(self) -> None:
        self.assertIsInstance(square_root(9), float)
        self.assertIsInstance(square_root(9.0), float)
        self.assertIsInstance(square_root("9"), float)

    def test_zero_is_valid_boundary(self) -> None:
        self.assertEqual(square_root(0), 0.0)
        self.assertEqual(square_root(0.0), 0.0)

    def test_result_squared_returns_original_value(self) -> None:
        for value in (2, 3.5, 12.75, 1234.5):
            with self.subTest(value=value):
                self.assertAlmostEqual(square_root(value) ** 2, value, places=10)


class SquareRootInvalidInputTest(unittest.TestCase):
    """Critério de aceitação: lidar com entradas vazias ou não numéricas."""

    def test_negative_numbers_are_rejected(self) -> None:
        for value in (-1, -0.5, -1e-9):
            with self.subTest(value=value):
                with self.assertRaises(DomainError) as ctx:
                    square_root(value)
                self.assertIn("negativo", str(ctx.exception))

    def test_empty_inputs_are_rejected(self) -> None:
        for value in (None, "", "   "):
            with self.subTest(value=value):
                with self.assertRaises(CalculatorError) as ctx:
                    square_root(value)
                self.assertIn("obrigatório", str(ctx.exception))

    def test_non_numeric_strings_are_rejected(self) -> None:
        for value in ("abc", "12abc", "raiz", "1,5"):
            with self.subTest(value=value):
                with self.assertRaises(CalculatorError) as ctx:
                    square_root(value)
                self.assertIn("não é um número válido", str(ctx.exception))

    def test_non_finite_values_are_rejected(self) -> None:
        for value in (float("nan"), float("inf"), float("-inf"), "nan", "inf"):
            with self.subTest(value=value):
                with self.assertRaises(CalculatorError):
                    square_root(value)

    def test_booleans_and_other_types_are_rejected(self) -> None:
        for value in (True, False, [4], {"value": 4}, object()):
            with self.subTest(value=value):
                with self.assertRaises(CalculatorError):
                    square_root(value)

    def test_errors_are_value_errors_for_easy_integration(self) -> None:
        self.assertIsInstance(CalculatorError("x"), ValueError)
        with self.assertRaises(ValueError):
            square_root(-4)


if __name__ == "__main__":
    unittest.main()
