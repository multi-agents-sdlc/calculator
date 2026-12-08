"""Pure arithmetic operations.

This is the domain layer: no argparse, no stdin, no stdout. Each function takes
numbers and returns a number, raising a :class:`calculator.errors.CalculatorError`
subclass when the operation is not mathematically defined.
"""

from __future__ import annotations

import math

from calculator.errors import (
    DivisionByZeroError,
    InvalidOperandError,
    NegativeSquareRootError,
    ResultNotFiniteError,
)

Number = int | float


def _as_number(value: object, name: str) -> Number:
    """Validate an operand and return it unchanged.

    ``bool`` is rejected on purpose: ``True`` is an ``int`` in Python and would
    silently turn "add true 1" into a nonsense calculation.
    """
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise InvalidOperandError(
            f"{name} must be a number, got {type(value).__name__}"
        )
    if isinstance(value, float) and not math.isfinite(value):
        raise InvalidOperandError(f"{name} must be a finite number")
    return value


def _finite_result(result: object) -> Number:
    if isinstance(result, bool) or not isinstance(result, (int, float)):
        raise ResultNotFiniteError("the result is not a real number")
    if isinstance(result, float) and not math.isfinite(result):
        raise ResultNotFiniteError(
            "the result is not a finite number (the operation overflowed)"
        )
    return result


def add(a: Number, b: Number) -> Number:
    """Return ``a + b``."""
    return _finite_result(_as_number(a, "a") + _as_number(b, "b"))


def subtract(a: Number, b: Number) -> Number:
    """Return ``a - b``."""
    return _finite_result(_as_number(a, "a") - _as_number(b, "b"))


def multiply(a: Number, b: Number) -> Number:
    """Return ``a * b``."""
    return _finite_result(_as_number(a, "a") * _as_number(b, "b"))


def divide(a: Number, b: Number) -> Number:
    """Return ``a / b``.

    Raises :class:`DivisionByZeroError` when ``b`` is zero (``-0.0`` included),
    because the quotient has no real value.
    """
    left = _as_number(a, "a")
    right = _as_number(b, "b")
    if right == 0:
        raise DivisionByZeroError("cannot divide by zero")
    return _finite_result(left / right)


def square_root(a: Number) -> float:
    """Return the real square root of ``a``.

    Raises :class:`NegativeSquareRootError` when ``a`` is negative, since real
    numbers have no root for a negative radicand.
    """
    radicand = _as_number(a, "a")
    if radicand < 0:
        raise NegativeSquareRootError(
            f"cannot take the square root of a negative number ({radicand})"
        )
    return math.sqrt(radicand)
