"""Testes unitários de validação e formatação de entrada."""

import unittest

from calculator.errors import InvalidOperandError, InvalidOptionError
from calculator.validation import format_number, parse_number, parse_option


class ParseNumberTest(unittest.TestCase):
    def test_accepts_integers(self):
        self.assertEqual(parse_number("42"), 42)
        self.assertEqual(parse_number(" -7 "), -7)
        self.assertIsInstance(parse_number("42"), int)

    def test_accepts_decimals(self):
        self.assertAlmostEqual(parse_number("2.5"), 2.5)
        self.assertAlmostEqual(parse_number("2,5"), 2.5)

    def test_rejects_empty_input(self):
        for raw in ("", "   ", None):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOperandError) as context:
                    parse_number(raw)
                self.assertIn("número", str(context.exception))

    def test_rejects_non_numeric_input(self):
        for raw in ("abc", "1.2.3", "12abc", "1 2", "--3"):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOperandError) as context:
                    parse_number(raw)
                message = str(context.exception)
                self.assertIn("número", message)
                self.assertIn("por exemplo", message)

    def test_rejects_non_finite_values(self):
        for raw in ("nan", "inf", "-inf", "1e400"):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOperandError):
                    parse_number(raw)


class ParseOptionTest(unittest.TestCase):
    def test_accepts_known_options(self):
        for raw, expected in (("1", "1"), (" 2 ", "2"), ("5", "5")):
            with self.subTest(raw=raw):
                self.assertEqual(parse_option(raw), expected)

    def test_rejects_unknown_options_with_hint(self):
        for raw in ("0", "6", "abc", "", "1.5"):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOptionError) as context:
                    parse_option(raw)
                self.assertIn("1 a 5", str(context.exception))


class FormatNumberTest(unittest.TestCase):
    def test_integral_floats_are_shown_without_decimals(self):
        self.assertEqual(format_number(4.0), "4")
        self.assertEqual(format_number(-0.0), "0")

    def test_decimals_are_shown_without_float_noise(self):
        self.assertEqual(format_number(0.1 + 0.2), "0.3")
        self.assertEqual(format_number(3.5), "3.5")
        self.assertEqual(format_number(42), "42")


if __name__ == "__main__":
    unittest.main()
