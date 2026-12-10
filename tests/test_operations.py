"""Unit tests for :mod:`calculator.operations`.

Only the Python standard library is used, so the suite runs on a clean
Python 3 installation with either of::

    python3 -m unittest discover
    python3 -m unittest discover -s tests
"""

import ast
import contextlib
import inspect
import io
import os
import sys
import unittest

# Make the repository root importable regardless of the working directory and
# of how ``unittest`` discovery names this module (``test_operations`` when
# discovering with ``-s tests``, ``tests.test_operations`` otherwise).
_REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from calculator import operations  # noqa: E402
from calculator.operations import (  # noqa: E402
    CalculatorError,
    DivisionByZeroError,
    add,
    divide,
    multiply,
    subtract,
)


class AdditionTests(unittest.TestCase):
    def test_add_integers(self):
        self.assertEqual(add(2, 3), 5)

    def test_add_keeps_int_type_for_int_operands(self):
        result = add(2, 3)
        self.assertIsInstance(result, int)

    def test_add_floats(self):
        self.assertAlmostEqual(add(0.5, 0.25), 0.75)

    def test_add_negative_and_zero(self):
        self.assertEqual(add(-2, -3), -5)
        self.assertEqual(add(-2, 3), 1)
        self.assertEqual(add(0, 0), 0)


class SubtractionTests(unittest.TestCase):
    def test_subtract_integers(self):
        self.assertEqual(subtract(10, 4), 6)

    def test_subtract_floats(self):
        self.assertAlmostEqual(subtract(1.5, 0.25), 1.25)

    def test_subtract_negative_results(self):
        self.assertEqual(subtract(4, 10), -6)
        self.assertEqual(subtract(-4, -10), 6)


class MultiplicationTests(unittest.TestCase):
    def test_multiply_integers(self):
        self.assertEqual(multiply(6, 7), 42)

    def test_multiply_negative_decimal(self):
        result = multiply(-2.5, 4)
        self.assertEqual(result, -10.0)
        self.assertIsInstance(result, float)

    def test_multiply_by_zero(self):
        self.assertEqual(multiply(123, 0), 0)
        self.assertEqual(multiply(-2.5, 0), 0.0)

    def test_multiply_negative_by_negative(self):
        self.assertEqual(multiply(-3, -4), 12)


class DivisionTests(unittest.TestCase):
    def test_divide_integers(self):
        # True division: divide(8, 2) is 4.0, and ``4.0 == 4``.
        self.assertEqual(divide(8, 2), 4)

    def test_divide_returns_float(self):
        self.assertIsInstance(divide(8, 2), float)

    def test_divide_with_remaining_fraction(self):
        self.assertEqual(divide(10, 4), 2.5)

    def test_divide_negative_numbers(self):
        self.assertEqual(divide(-9, 3), -3)
        self.assertEqual(divide(9, -3), -3)
        self.assertEqual(divide(-9, -3), 3)

    def test_divide_decimals(self):
        self.assertAlmostEqual(divide(-2.5, 4), -0.625)


class DivisionByZeroTests(unittest.TestCase):
    def test_integer_zero_divisor_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0)

    def test_float_zero_divisor_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0.0)

    def test_negative_zero_divisor_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, -0.0)

    def test_zero_dividend_still_raises(self):
        with self.assertRaises(DivisionByZeroError):
            divide(0, 0)

    def test_generic_zero_division_error_is_not_leaked(self):
        try:
            divide(5, 0)
        except DivisionByZeroError as error:
            self.assertNotIsInstance(error, ZeroDivisionError)
        else:  # pragma: no cover - guards against a silently missing raise
            self.fail("divide(5, 0) did not raise DivisionByZeroError")

    def test_error_message_is_readable(self):
        with self.assertRaises(DivisionByZeroError) as context:
            divide(5, 0)
        message = str(context.exception)
        self.assertTrue(message.strip())
        self.assertIn("zero", message.lower())

    def test_module_is_still_usable_after_a_failed_division(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0)
        self.assertEqual(divide(8, 2), 4)


class DomainErrorTests(unittest.TestCase):
    def test_division_by_zero_error_is_a_calculator_error(self):
        self.assertTrue(issubclass(DivisionByZeroError, CalculatorError))

    def test_calculator_error_is_a_plain_exception(self):
        self.assertTrue(issubclass(CalculatorError, Exception))

    def test_division_by_zero_error_is_not_generic_zero_division(self):
        self.assertFalse(issubclass(DivisionByZeroError, ZeroDivisionError))

    def test_default_message(self):
        self.assertEqual(str(DivisionByZeroError()), DivisionByZeroError.DEFAULT_MESSAGE)


class PurityTests(unittest.TestCase):
    """The module must have no I/O and no mutable global state."""

    FORBIDDEN_CALLS = {"print", "input", "eval", "exec", "open", "breakpoint"}

    def test_module_source_has_no_forbidden_calls(self):
        tree = ast.parse(inspect.getsource(operations))
        called = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Call):
                if isinstance(node.func, ast.Name):
                    called.add(node.func.id)
                elif isinstance(node.func, ast.Attribute):
                    called.add(node.func.attr)
        self.assertEqual(
            called & self.FORBIDDEN_CALLS,
            set(),
            "operations.py must not perform I/O or evaluate dynamic code",
        )

    def test_module_body_only_contains_definitions(self):
        tree = ast.parse(inspect.getsource(operations))
        allowed = (
            ast.Expr,  # module docstring
            ast.Import,
            ast.ImportFrom,
            ast.Assign,
            ast.AnnAssign,
            ast.ClassDef,
            ast.FunctionDef,
        )
        for node in tree.body:
            self.assertIsInstance(
                node,
                allowed,
                "top level statement %r would be a side effect on import"
                % ast.dump(node),
            )

    def test_module_has_docstring(self):
        self.assertTrue((operations.__doc__ or "").strip())

    def test_public_api_is_explicit(self):
        self.assertEqual(
            set(operations.__all__),
            {
                "CalculatorError",
                "DivisionByZeroError",
                "Number",
                "add",
                "subtract",
                "multiply",
                "divide",
            },
        )
        for name in operations.__all__:
            self.assertTrue(hasattr(operations, name))

    def test_calls_do_not_write_to_stdout_or_stderr(self):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            add(2, 3)
            subtract(10, 4)
            multiply(6, 7)
            divide(8, 2)
            with self.assertRaises(DivisionByZeroError):
                divide(5, 0)
        self.assertEqual(out.getvalue(), "")
        self.assertEqual(err.getvalue(), "")

    def test_calls_do_not_mutate_module_state(self):
        before = set(vars(operations))
        add(2, 3)
        subtract(10, 4)
        multiply(-2.5, 4)
        divide(8, 2)
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0)
        self.assertEqual(set(vars(operations)), before)

    def test_same_inputs_produce_same_outputs(self):
        self.assertEqual(
            [add(2, 3), subtract(10, 4), multiply(6, 7), divide(8, 2)],
            [add(2, 3), subtract(10, 4), multiply(6, 7), divide(8, 2)],
        )


class DocumentationTests(unittest.TestCase):
    def test_floating_point_limitation_is_documented(self):
        docstring = (operations.__doc__ or "").lower()
        self.assertIn("floating point", docstring)

    def test_floating_point_rounding_is_a_known_limitation(self):
        # Documents the accepted limitation instead of silently promising
        # exact decimal arithmetic.
        self.assertNotEqual(add(0.1, 0.2), 0.3)
        self.assertAlmostEqual(add(0.1, 0.2), 0.3)


if __name__ == "__main__":
    unittest.main()
