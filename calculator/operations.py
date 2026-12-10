"""Pure arithmetic operations used by the calculator application.

This module is the domain core of the calculator: four pure functions that
implement addition, subtraction, multiplication and division.

Rules honoured here:

* No reading of user input and no writing to the standard output. The functions
  only compute and return their result, so they can be reused by the expression
  parser and by the command line interface layers.
* No mutable global state: every call is deterministic and side effect free.
* Importing this module executes nothing but definitions, so it never blocks
  waiting for input.
* ``divide`` reports an invalid operation with :class:`DivisionByZeroError`,
  a domain error, instead of leaking the builtin :class:`ZeroDivisionError`.

Known limitation: results are computed with Python's builtin ``int``/``float``
types, therefore decimal inputs are subject to the usual binary floating point
rounding (``0.1 + 0.2`` is not exactly ``0.3``). This is accepted for the
current scope; moving to :class:`decimal.Decimal` is only worth doing if an
explicit precision requirement shows up.
"""

from typing import Union

Number = Union[int, float]

__all__ = [
    "CalculatorError",
    "DivisionByZeroError",
    "Number",
    "add",
    "subtract",
    "multiply",
    "divide",
]


class CalculatorError(Exception):
    """Base class for the domain errors raised by the calculator."""


class DivisionByZeroError(CalculatorError):
    """Raised when a division by zero is attempted.

    It is a domain error, so callers (parser/CLI) can catch
    :class:`CalculatorError` and show a readable message instead of a
    traceback, and it deliberately does not inherit from
    :class:`ZeroDivisionError`.
    """

    DEFAULT_MESSAGE = "divisão por zero"

    def __init__(self, message: str = DEFAULT_MESSAGE) -> None:
        super().__init__(message)


def add(a: Number, b: Number) -> Number:
    """Return the sum of ``a`` and ``b``.

    >>> add(2, 3)
    5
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
    >>> multiply(-2.5, 4)
    -10.0
    """
    return a * b


def divide(a: Number, b: Number) -> float:
    """Return ``a`` divided by ``b`` using true division.

    ``b`` is compared to zero, so ``0``, ``0.0`` and ``-0.0`` all raise
    :class:`DivisionByZeroError` rather than the builtin
    :class:`ZeroDivisionError` of the underlying operator.

    The result is a ``float`` (``divide(8, 2)`` is ``4.0``, which compares
    equal to ``4``); rendering it as ``4`` in the console is the job of the
    presentation layer.

    >>> divide(8, 2)
    4.0
    >>> divide(10, 4)
    2.5
    """
    if b == 0:
        raise DivisionByZeroError()
    return a / b
