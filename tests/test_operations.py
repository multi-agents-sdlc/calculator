"""Testes unitários das operações aritméticas puras."""

import contextlib
import importlib
import io
import unittest

from calc import operations
from calc.operations import (
    DivisionByZeroError,
    add,
    divide,
    multiply,
    subtract,
)


class TestAdd(unittest.TestCase):
    def test_add_integers(self) -> None:
        self.assertEqual(add(2, 3), 5)

    def test_add_decimals(self) -> None:
        self.assertEqual(add(0.5, 0.25), 0.75)

    def test_add_negative(self) -> None:
        self.assertEqual(add(-3, 1), -2)


class TestSubtract(unittest.TestCase):
    def test_subtract_gives_negative_result(self) -> None:
        self.assertEqual(subtract(7, 10), -3)

    def test_subtract_decimals(self) -> None:
        self.assertEqual(subtract(2.5, 2.5), 0.0)


class TestMultiply(unittest.TestCase):
    def test_multiply_int_by_float(self) -> None:
        result = multiply(4, 2.5)

        self.assertEqual(result, 10.0)
        self.assertIsInstance(result, float)

    def test_multiply_by_zero(self) -> None:
        self.assertEqual(multiply(0, 7), 0)

    def test_multiply_negative(self) -> None:
        self.assertEqual(multiply(-2, 3.5), -7.0)


class TestDivide(unittest.TestCase):
    def test_divide_exact(self) -> None:
        result = divide(9, 3)

        self.assertEqual(result, 3.0)
        self.assertIsInstance(result, float)

    def test_divide_decimals(self) -> None:
        self.assertAlmostEqual(divide(1, 4), 0.25)

    def test_divide_by_zero_raises_domain_error(self) -> None:
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0)

    def test_divide_by_zero_is_a_zero_division_error(self) -> None:
        self.assertTrue(issubclass(DivisionByZeroError, ZeroDivisionError))

    def test_divide_by_zero_message_is_explicit(self) -> None:
        with self.assertRaises(DivisionByZeroError) as ctx:
            divide(5, 0.0)

        self.assertIn("zero", str(ctx.exception).lower())

    def test_divide_by_zero_prints_nothing(self) -> None:
        stdout, stderr = io.StringIO(), io.StringIO()

        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            with self.assertRaises(DivisionByZeroError):
                divide(5, 0)

        self.assertEqual(stdout.getvalue(), "")
        self.assertEqual(stderr.getvalue(), "")


class TestInvalidOperands(unittest.TestCase):
    def test_non_numeric_operand_is_rejected(self) -> None:
        for operation in (add, subtract, multiply, divide):
            with self.subTest(operation=operation.__name__):
                with self.assertRaises(TypeError):
                    operation("abc", 1)

    def test_non_numeric_second_operand_is_rejected(self) -> None:
        with self.assertRaises(TypeError):
            add(1, None)

    def test_invalid_operand_prints_nothing(self) -> None:
        stdout, stderr = io.StringIO(), io.StringIO()

        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            with self.assertRaises(TypeError):
                multiply(1, "abc")

        self.assertEqual(stdout.getvalue(), "")
        self.assertEqual(stderr.getvalue(), "")


class TestModulePurity(unittest.TestCase):
    def test_operations_do_not_print(self) -> None:
        stdout, stderr = io.StringIO(), io.StringIO()

        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            add(2, 3)
            subtract(7, 10)
            multiply(4, 2.5)
            divide(9, 3)

        self.assertEqual(stdout.getvalue(), "")
        self.assertEqual(stderr.getvalue(), "")

    def test_import_has_no_output_side_effects(self) -> None:
        stdout, stderr = io.StringIO(), io.StringIO()

        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            importlib.reload(operations)

        self.assertEqual(stdout.getvalue(), "")
        self.assertEqual(stderr.getvalue(), "")

    def test_module_exposes_public_api(self) -> None:
        for name in ("add", "subtract", "multiply", "divide", "DivisionByZeroError"):
            with self.subTest(name=name):
                self.assertIn(name, operations.__all__)
                self.assertTrue(hasattr(operations, name))


if __name__ == "__main__":
    unittest.main()
