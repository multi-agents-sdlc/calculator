"""Testes da operação de divisão e da validação de entradas."""

import unittest

from calculator import (
    DivisionByZeroError,
    InvalidNumberError,
    calculate,
    divide,
    parse_number,
)


class DivideTests(unittest.TestCase):
    """Dado dois números, a função devolve o quociente."""

    def test_divides_two_integers(self):
        self.assertEqual(divide(10, 2), 5)

    def test_divides_floats(self):
        self.assertAlmostEqual(divide(7.5, 2.5), 3.0)

    def test_divides_integer_by_float(self):
        self.assertAlmostEqual(divide(1, 4), 0.25)

    def test_divides_negative_numbers(self):
        self.assertEqual(divide(-9, 3), -3)

    def test_returns_float_result(self):
        self.assertIsInstance(divide(10, 4), float)

    def test_zero_dividend_is_allowed(self):
        self.assertEqual(divide(0, 5), 0)


class DivideByZeroTests(unittest.TestCase):
    """O divisor zero produz uma mensagem de erro clara."""

    def test_zero_divisor_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError) as ctx:
            divide(10, 0)
        self.assertIn("zero", str(ctx.exception))

    def test_zero_float_divisor_raises(self):
        with self.assertRaises(DivisionByZeroError):
            divide(3.5, 0.0)

    def test_calculate_returns_error_message_on_zero_divisor(self):
        result = calculate(10, 0)
        self.assertIsInstance(result, str)
        self.assertEqual(result, "Erro: não é possível dividir por zero.")

    def test_error_message_present_for_textual_zero_divisor(self):
        self.assertEqual(
            calculate("7", "0"),
            "Erro: não é possível dividir por zero.",
        )


class DivideInputValidationTests(unittest.TestCase):
    """Entradas vazias ou não numéricas devolvem mensagem de erro."""

    def test_rejects_non_numeric_string(self):
        with self.assertRaises(InvalidNumberError):
            divide("abc", 2)  # type: ignore[arg-type]

    def test_rejects_boolean(self):
        with self.assertRaises(InvalidNumberError):
            divide(True, 2)  # type: ignore[arg-type]

    def test_parse_number_handles_empty_string(self):
        with self.assertRaises(InvalidNumberError):
            parse_number("   ")

    def test_parse_number_handles_none(self):
        with self.assertRaises(InvalidNumberError):
            parse_number(None)

    def test_parse_number_accepts_numeric_string(self):
        self.assertEqual(parse_number(" 12.5 "), 12.5)

    def test_parse_number_accepts_comma_decimal_separator(self):
        self.assertEqual(parse_number("3,5"), 3.5)

    def test_calculate_returns_error_message_for_empty_input(self):
        self.assertIn("vazia", calculate("", 2))

    def test_calculate_returns_error_message_for_non_numeric_input(self):
        self.assertIn("não é um número", calculate(5, "abc"))

    def test_calculate_returns_quotient_for_numeric_strings(self):
        self.assertEqual(calculate("8", "2"), 4)


class CalculateContractTests(unittest.TestCase):
    """A fachada aceita números e texto e respeita a operação pedida."""

    def test_default_operation_is_division(self):
        self.assertEqual(calculate(9, 3), 3)

    def test_accepts_supported_operation_aliases(self):
        for alias in ("/", "divisao", "divisão", "divide", "÷", "DIVIDE"):
            with self.subTest(alias=alias):
                self.assertEqual(calculate(9, 3, alias), 3)

    def test_unsupported_operation_returns_message(self):
        self.assertIn("não suportada", calculate(9, 3, "multiplicar"))


if __name__ == "__main__":
    unittest.main()
