"""Unit tests for the pure arithmetic core in ``calculator.operations``."""

import unittest
from contextlib import redirect_stdout
from io import StringIO

from calculator.operations import add, divide, multiply, subtract


class SilenceMixin:
    """Capture stdout so tests can assert the core never prints."""

    def call(self, func, *args):
        buffer = StringIO()
        with redirect_stdout(buffer):
            result = func(*args)
        return result, buffer.getvalue()


class AddTests(SilenceMixin, unittest.TestCase):
    def test_adds_integers(self):
        result, out = self.call(add, 2, 3)

        self.assertEqual(result, 5)
        self.assertIsInstance(result, int)
        self.assertEqual(out, "")

    def test_preserves_floating_point_arithmetic(self):
        result, out = self.call(add, 2.5, 0.5)

        self.assertEqual(result, 3.0)
        self.assertIsInstance(result, float)
        self.assertEqual(out, "")

    def test_mixed_operands_return_float(self):
        self.assertEqual(add(2, 0.5), 2.5)


class SubtractTests(SilenceMixin, unittest.TestCase):
    def test_subtracts_integers(self):
        result, out = self.call(subtract, 10, 4)

        self.assertEqual(result, 6)
        self.assertIsInstance(result, int)
        self.assertEqual(out, "")

    def test_supports_negative_results(self):
        self.assertEqual(subtract(4, 10), -6)


class MultiplyTests(SilenceMixin, unittest.TestCase):
    def test_multiplies_integers(self):
        result, out = self.call(multiply, 6, 7)

        self.assertEqual(result, 42)
        self.assertIsInstance(result, int)
        self.assertEqual(out, "")

    def test_multiplies_by_zero(self):
        self.assertEqual(multiply(6, 0), 0)


class DivideTests(SilenceMixin, unittest.TestCase):
    def test_exact_integer_division_returns_int(self):
        result, out = self.call(divide, 9, 3)

        self.assertEqual(result, 3)
        self.assertIsInstance(result, int)
        self.assertEqual(out, "")

    def test_inexact_division_returns_float(self):
        self.assertEqual(divide(10, 4), 2.5)

    def test_float_operands_return_float(self):
        result = divide(9.0, 3.0)

        self.assertEqual(result, 3.0)
        self.assertIsInstance(result, float)

    def test_division_by_zero_raises_without_printing(self):
        for divisor in (0, 0.0, -0.0):
            with self.subTest(divisor=divisor):
                buffer = StringIO()
                with redirect_stdout(buffer):
                    with self.assertRaises(ZeroDivisionError):
                        divide(5, divisor)
                self.assertEqual(buffer.getvalue(), "")

    def test_zero_division_message_is_user_friendly(self):
        with self.assertRaises(ZeroDivisionError) as ctx:
            divide(5, 0)

        self.assertIn("zero", str(ctx.exception).lower())


class PurityTests(unittest.TestCase):
    def test_repeated_calls_do_not_accumulate_state(self):
        self.assertEqual(add(2, 3), 5)
        self.assertEqual(add(10, 4), 14)
        self.assertEqual(subtract(10, 4), 6)
        self.assertEqual(multiply(6, 7), 42)
        self.assertEqual(divide(9, 3), 3)
        self.assertEqual(add(2, 3), 5)

    def test_failing_division_does_not_affect_later_calls(self):
        with self.assertRaises(ZeroDivisionError):
            divide(5, 0)

        self.assertEqual(divide(9, 3), 3)

    def test_operations_do_not_mutate_operands(self):
        a, b = 7, 2

        add(a, b)
        subtract(a, b)
        multiply(a, b)
        divide(a, b)

        self.assertEqual((a, b), (7, 2))


if __name__ == "__main__":
    unittest.main()
