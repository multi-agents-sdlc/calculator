"""Testes unitários das operações aritméticas puras."""

import contextlib
import importlib
import io
import os
import subprocess
import sys
import unittest

# Garante que a raiz do repositório está no ``sys.path`` antes de importar
# ``calculator``. Assim a suite funciona com ``python -m unittest discover``
# e com ``python -m unittest discover -s tests`` (independentemente de o
# discovery importar ``test_operations`` ou ``tests.test_operations``) e a
# partir de qualquer diretório de trabalho, sem ``PYTHONPATH``.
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

    def test_add_keeps_int_type(self):
        self.assertIsInstance(add(2, 3), int)

    def test_add_floats_and_negatives(self):
        self.assertAlmostEqual(add(-2.5, 4), 1.5)

    def test_add_zero(self):
        self.assertEqual(add(0, 0), 0)


class SubtractionTest(unittest.TestCase):
    def test_subtract_ints(self):
        self.assertEqual(subtract(10, 4), 6)

    def test_subtract_result_negative(self):
        self.assertEqual(subtract(4, 10), -6)

    def test_subtract_decimals(self):
        self.assertAlmostEqual(subtract(2.5, 1.25), 1.25)


class MultiplicationTest(unittest.TestCase):
    def test_multiply_ints(self):
        self.assertEqual(multiply(6, 7), 42)

    def test_multiply_negative_decimal(self):
        self.assertEqual(multiply(-2.5, 4), -10.0)

    def test_multiply_zero(self):
        self.assertEqual(multiply(0, 123.45), 0)


class DivisionTest(unittest.TestCase):
    def test_divide_even(self):
        self.assertEqual(divide(8, 2), 4)

    def test_divide_by_zero_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0)

    def test_divide_by_zero_is_not_generic_zero_division_error(self):
        with self.assertRaises(DivisionByZeroError) as ctx:
            divide(5, 0)
        self.assertNotIsInstance(ctx.exception, ZeroDivisionError)
        self.assertIsInstance(ctx.exception, CalculatorError)

    def test_divide_by_float_zero_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, 0.0)

    def test_divide_by_negative_zero_raises_domain_error(self):
        with self.assertRaises(DivisionByZeroError):
            divide(5, -0.0)

    def test_divide_error_message_is_readable(self):
        with self.assertRaises(DivisionByZeroError) as ctx:
            divide(5, 0)
        self.assertEqual(str(ctx.exception), "divisão por zero")

    def test_divide_decimal_result(self):
        self.assertAlmostEqual(divide(1, 4), 0.25)

    def test_divide_negative_operands(self):
        self.assertEqual(divide(-10, 2), -5)


class KnownLimitationTest(unittest.TestCase):
    """Documenta a limitação conhecida de vírgula flutuante binária."""

    def test_decimal_precision_is_binary_float(self):
        # 0.1 + 0.2 não é exatamente 0.3 em vírgula flutuante binária.
        self.assertAlmostEqual(add(0.1, 0.2), 0.3, places=12)
        self.assertNotEqual(repr(add(0.1, 0.2)), repr(0.3))


class PurityTest(unittest.TestCase):
    """As funções são puras: sem input, sem print e sem estado global."""

    def test_operations_do_not_print(self):
        buffer = io.StringIO()
        with contextlib.redirect_stdout(buffer), contextlib.redirect_stderr(buffer):
            add(2, 3)
            subtract(10, 4)
            multiply(6, 7)
            divide(8, 2)
            with self.assertRaises(DivisionByZeroError):
                divide(5, 0)
        self.assertEqual(buffer.getvalue(), "")

    def test_import_has_no_side_effects(self):
        buffer = io.StringIO()
        with contextlib.redirect_stdout(buffer), contextlib.redirect_stderr(buffer):
            importlib.reload(operations)
        self.assertEqual(buffer.getvalue(), "")

    def test_import_in_clean_interpreter_produces_no_output(self):
        """Importar o módulo não imprime nem bloqueia à espera de input."""
        env = dict(os.environ)
        env["PYTHONPATH"] = _REPO_ROOT
        env.pop("PYTHONWARNINGS", None)
        completed = subprocess.run(
            [sys.executable, "-c", "import calculator.operations"],
            cwd=_REPO_ROOT,
            env=env,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=60,
        )
        self.assertEqual(completed.returncode, 0, completed.stderr.decode())
        self.assertEqual(completed.stdout.decode(), "")
        self.assertEqual(completed.stderr.decode(), "")

    def test_functions_are_callable_and_public(self):
        for name in ("add", "subtract", "multiply", "divide"):
            self.assertTrue(callable(getattr(operations, name)))

    def test_calls_do_not_change_module_state(self):
        before = dict(vars(operations))
        add(2, 3)
        divide(8, 2)
        with self.assertRaises(DivisionByZeroError):
            divide(1, 0)
        after = dict(vars(operations))
        self.assertEqual(set(before), set(after))


if __name__ == "__main__":
    unittest.main()
