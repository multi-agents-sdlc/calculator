"""Pure arithmetic operations used by the console calculator.

This module contains the calculation core and nothing else: no ``input()``,
no ``print()``, no global mutable state. Every function is a pure binary
operation over numbers, so it can be reused by the console menu (or any other
front-end) and tested in isolation.

Supported operands are ``int`` and ``float`` instances. Results follow the
usual Python arithmetic rules, i.e. they are ``int`` when every operand is an
``int`` and the exact result is integral, and ``float`` otherwise.
"""

from __future__ import annotations

from typing import Union

Number = Union[int, float]

__all__ = ["Number", "add", "subtract", "multiply", "divide"]


def add(a: Number, b: Number) -> Number:
    """Return the sum of ``a`` and ``b``.

    >>> add(2, 3)
    5
    >>> add(2.5, 0.5)
    3.0
    """
    return a + b


def subtract(a: Number, b: Number) -> Number:
    """Return ``a`` minus ``b``.

    >>> subtract(10, 4)
    6
    """
    return a - b


def multiply(a: Number, b: Number) -> Number:
    """Return the product of ``a`` and ``b``.

    >>> multiply(6, 7)
    42
    """
    return a * b


def divide(a: Number, b: Number) -> Number:
    """Return ``a`` divided by ``b``.

    Raises ``ZeroDivisionError`` when ``b`` is zero (``0``, ``0.0`` or
    ``-0.0``); nothing is printed to stdout.

    When both operands are ``int`` and the division is exact, the result is an
    ``int`` (``divide(9, 3) == 3``); otherwise it is a ``float``
    (``divide(10, 4) == 2.5``).

    >>> divide(9, 3)
    3
    >>> divide(5, 0)
    Traceback (most recent call last):
        ...
    ZeroDivisionError: A divisão por zero não é permitida.
    """
    if b == 0:
        raise ZeroDivisionError("A divisão por zero não é permitida.")

    result = a / b
    if isinstance(a, int) and isinstance(b, int) and float(result).is_integer():
        return int(result)
    return result
