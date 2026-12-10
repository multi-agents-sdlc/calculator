import unittest

from calculator.errors import ValidationError
from calculator.validation import parse_menu_option, parse_number


class ParseNumberTests(unittest.TestCase):
    def test_integer_text(self):
        self.assertEqual(parse_number("42"), 42.0)

    def test_decimal_with_dot(self):
        self.assertEqual(parse_number("3.5"), 3.5)

    def test_decimal_with_comma(self):
        self.assertEqual(parse_number("3,5"), 3.5)

    def test_surrounding_whitespace_is_ignored(self):
        self.assertEqual(parse_number("  7  "), 7.0)

    def test_negative_number(self):
        self.assertEqual(parse_number("-4"), -4.0)

    def test_empty_text_is_rejected(self):
        with self.assertRaises(ValidationError):
            parse_number("   ")

    def test_non_numeric_text_is_rejected(self):
        with self.assertRaises(ValidationError) as context:
            parse_number("abc")

        self.assertIn("abc", str(context.exception))

    def test_non_finite_text_is_rejected(self):
        with self.assertRaises(ValidationError):
            parse_number("nan")

    def test_infinite_text_is_rejected(self):
        with self.assertRaises(ValidationError):
            parse_number("inf")


class ParseMenuOptionTests(unittest.TestCase):
    allowed = {"0", "1", "2", "3", "4"}

    def test_supported_option_is_returned(self):
        self.assertEqual(parse_menu_option("3", self.allowed), "3")

    def test_surrounding_whitespace_is_ignored(self):
        self.assertEqual(parse_menu_option(" 2 ", self.allowed), "2")

    def test_out_of_range_option_is_rejected(self):
        with self.assertRaises(ValidationError):
            parse_menu_option("9", self.allowed)

    def test_non_numeric_option_is_rejected(self):
        with self.assertRaises(ValidationError):
            parse_menu_option("abc", self.allowed)

    def test_empty_option_is_rejected(self):
        with self.assertRaises(ValidationError):
            parse_menu_option("", self.allowed)


if __name__ == "__main__":
    unittest.main()
