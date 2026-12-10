"""Testes unitários das operações aritméticas puras.

Apenas biblioteca padrão (``unittest``, ``ast``, ``contextlib``, ``inspect``,
``io``, ``os``, ``sys``), sem dependências externas.
"""

import ast
import contextlib
import inspect
import io
import os
import sys
import unittest

# Garante que a raiz do repositório está no ``sys.path`` antes de importar
# ``calculator``. Necessário porque ``python -m unittest discover -s tests``
# coloca ``tests/`` (e não a raiz) no início do ``sys.path``. Funciona também
# com ``python -m unittest discover`` e a partir de qualquer diretório de
# trabalho, sem depender de ``PYTHONPATH``.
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


class AdditionTest(unittest.TestCase):
    def test_add_ints(self):
        self.assertEqual(add(2, 3), 5)
        self.assertIsInstance(add(2, 3), int)

    def test_add_zero(self):
        self.assertEqual(add(0, 0), 0)

    def test_add_floats_and_negatives(self):
        self.assertAlmostEqual(add(-2.5, 4), 1.5)
        self.assertAlmostEqual(add(-2.5, -4), -6.5)


class SubtractionTest(unittest.TestCase):
    def test_subtract_ints(self):
        self.assertEqual(subtract(10, 4), 6)

    def test_subtract_negative_result(self):
        self.assertEqual(subtract(4, 10), -6)

    def test_subtract_decimals(self):
        self.assertAlmostEqual(subtract(2.5, 1.25), 1.25)


class MultiplicationTest(unittest.TestCase):
    def test_multiply_ints(self):
        self.assertEqual(multiply(6, 7), 42)

    def test_multiply_negative_decimal(self):
        self.assertEqual(multiply(-2.5, 4), -10.0)

    def test_multiply_by_zero(self):
        self.assertEqual(multiply(0, 123.45), 0)


class DivisionTest(unittest.TestCase):
    def test_divide_even(self):
        self.assertEqual(divide(8, 2), 4)

    def test_divide_decimal_result(self):
        self.assertAlmostEqual(divide(1, 4), 0.25)

    def test_divide_negative_operands(self):
        self.assertEqual(divide(-10, 2), -5)


class DivisionByZeroTest(unittest.TestCase):
    def test_int_zero_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0)

    def test_float_zero_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0.0)

    def test_negative_zero_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, -0.0)

    def test_not_generic_zero_division_error(self):
        with self.assertRaises(DivisionByZeroError) as ctx:
            divide(5, 0)
        self.assertNotIsInstance(ctx.exception, ZeroDivisionError)
        self.assertIsInstance(ctx.exception, CalculatorError)

    def test_error_is_domain_exception_of_module(self):
        self.assertTrue(issubclass(DivisionByZeroError, CalculatorError))
        self.assertTrue(issubclass(CalculatorError, Exception))
        self.assertEqual(CalculatorError.__module__, operations.__name__)

    def test_error_message_is_readable(self):
        with self.assertRaises(DivisionByZeroError) as ctx:
            divide(5, 0)
        self.assertEqual(str(ctx.exception), "divisão por zero")


class PurityTest(unittest.TestCase):
    """As funções são puras: sem ``input``, sem ``print``, sem estado global."""

    def test_operations_do_not_write_to_stdout_or_stderr(self):
        buffer = io.StringIO()
        with contextlib.redirect_stdout(buffer), contextlib.redirect_stderr(buffer):
            add(2, 3)
            subtract(10, 4)
            multiply(6, 7)
            divide(8, 2)
            with self.assertRaises(DivisionByZeroError):
                divide(5, 0)
        self.assertEqual(buffer.getvalue(), "")

    def test_module_source_calls_neither_print_nor_input(self):
        tree = ast.parse(inspect.getsource(operations))
        forbidden = {"print", "input"}
        called = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
                called.add(node.func.id)
        self.assertEqual(called & forbidden, set())

    def test_calls_do_not_change_module_namespace(self):
        before = set(vars(operations))
        add(2, 3)
        subtract(10, 4)
        multiply(6, 7)
        divide(8, 2)
        with self.assertRaises(DivisionByZeroError):
            divide(1, 0)
        self.assertEqual(set(vars(operations)), before)

    def test_public_api_is_callable(self):
        for name in ("add", "subtract", "multiply", "divide"):
            self.assertTrue(callable(getattr(operations, name)))

    def test_repeated_calls_are_deterministic(self):
        for _ in range(3):
            self.assertEqual(add(2, 3), 5)
            self.assertEqual(multiply(6, 7), 42)
            self.assertAlmostEqual(divide(8, 2), 4)


class KnownLimitationTest(unittest.TestCase):
    """Limitação conhecida e aceite: vírgula flutuante binária."""

    def test_decimal_precision_is_binary_float(self):
        # 0.1 + 0.2 não é exatamente 0.3 em vírgula flutuante binária.
        self.assertAlmostEqual(add(0.1, 0.2), 0.3, places=12)
        self.assertNotEqual(repr(add(0.1, 0.2)), repr(0.3))


if __name__ == "__main__":
    unittest.main()
