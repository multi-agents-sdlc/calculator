"""Testes da operação de divisão.

Cobrem os critérios de aceitação da task:
- dois números devolvem o quociente entre eles;
- entradas inteiras e flutuantes (e texto numérico, tal como chega da UI);
- divisor zero devolve mensagem de erro;
- entradas vazias ou não numéricas devolvem mensagem de erro.
"""

import math
import unittest

from calculator import CalculatorError, divide


class DivideSuccessTest(unittest.TestCase):
    """Casos de sucesso da divisão."""

    def test_integers_return_quotient(self) -> None:
        self.assertEqual(divide(10, 2), 5.0)

    def test_integers_with_remainder(self) -> None:
        self.assertEqual(divide(7, 2), 3.5)

    def test_floats_return_quotient(self) -> None:
        self.assertEqual(divide(7.5, 2.5), 3.0)

    def test_mixed_integer_and_float(self) -> None:
        self.assertEqual(divide(1, 4.0), 0.25)

    def test_negative_numbers(self) -> None:
        self.assertEqual(divide(-9, 3), -3.0)
        self.assertEqual(divide(9, -3), -3.0)
        self.assertEqual(divide(-9, -3), 3.0)

    def test_zero_numerator(self) -> None:
        self.assertEqual(divide(0, 5), 0.0)

    def test_result_is_float(self) -> None:
        self.assertIsInstance(divide(9, 3), float)

    def test_numeric_strings_are_accepted(self) -> None:
        # Entradas de formulários/CLI chegam como texto.
        self.assertEqual(divide("10", "4"), 2.5)
        self.assertEqual(divide(" 2.5 ", "-0.5"), -5.0)

    def test_very_large_and_small_values(self) -> None:
        self.assertTrue(math.isclose(divide(1e10, 1e-10), 1e20, rel_tol=1e-12))
        self.assertTrue(math.isclose(divide(1, 1e10), 1e-10, rel_tol=1e-12))


class DivideByZeroTest(unittest.TestCase):
    """Divisão por zero devolve mensagem de erro."""

    def test_zero_divisor_returns_error_message(self) -> None:
        with self.assertRaises(CalculatorError) as ctx:
            divide(10, 0)

        self.assertEqual(str(ctx.exception), "Não é possível dividir por zero.")

    def test_float_zero_divisor_returns_error_message(self) -> None:
        with self.assertRaises(CalculatorError) as ctx:
            divide(1.5, 0.0)

        self.assertEqual(ctx.exception.message, "Não é possível dividir por zero.")

    def test_negative_zero_divisor_returns_error_message(self) -> None:
        with self.assertRaises(CalculatorError) as ctx:
            divide(1, -0.0)

        self.assertEqual(str(ctx.exception), "Não é possível dividir por zero.")

    def test_zero_as_text_divisor_returns_error_message(self) -> None:
        with self.assertRaises(CalculatorError) as ctx:
            divide("10", "0")

        self.assertEqual(str(ctx.exception), "Não é possível dividir por zero.")

    def test_error_is_a_value_error(self) -> None:
        # Mantém compatibilidade com handlers genéricos de ValueError.
        with self.assertRaises(ValueError):
            divide(10, 0)


class DivideInvalidInputTest(unittest.TestCase):
    """Entradas vazias ou não numéricas devolvem mensagem de erro."""

    def test_empty_string_dividend(self) -> None:
        with self.assertRaises(CalculatorError) as ctx:
            divide("", 2)

        self.assertIn("numerador", str(ctx.exception))

    def test_blank_string_divisor(self) -> None:
        with self.assertRaises(CalculatorError) as ctx:
            divide(2, "   ")

        self.assertIn("divisor", str(ctx.exception))

    def test_none_dividend(self) -> None:
        with self.assertRaises(CalculatorError) as ctx:
            divide(None, 2)

        self.assertIn("numerador", str(ctx.exception))

    def test_none_divisor(self) -> None:
        with self.assertRaises(CalculatorError) as ctx:
            divide(2, None)

        self.assertIn("divisor", str(ctx.exception))

    def test_non_numeric_text(self) -> None:
        with self.assertRaises(CalculatorError) as ctx:
            divide("dez", 2)

        self.assertIn("não é um número", str(ctx.exception))

    def test_non_numeric_text_divisor(self) -> None:
        with self.assertRaises(CalculatorError) as ctx:
            divide(2, "abc")

        self.assertIn("divisor", str(ctx.exception))

    def test_booleans_are_rejected(self) -> None:
        with self.assertRaises(CalculatorError):
            divide(True, 2)
        with self.assertRaises(CalculatorError):
            divide(2, False)

    def test_nan_dividend_is_rejected(self) -> None:
        with self.assertRaises(CalculatorError):
            divide(float("nan"), 2)

    def test_infinite_divisor_is_rejected(self) -> None:
        with self.assertRaises(CalculatorError):
            divide(2, float("inf"))


if __name__ == "__main__":  # pragma: no cover
    unittest.main()
