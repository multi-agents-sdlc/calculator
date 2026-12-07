"""Arithmetic operations of the calculator.

Each operation receives untrusted input, validates it through
:mod:`calculator.validation` and returns the result using the native numeric
types of Python (``int`` when both operands are integers, ``float``
otherwise).
"""

from __future__ import annotations

from calculator.validation import Number, to_number

__all__ = ["multiply"]


def multiply(left: object, right: object) -> Number:
    """Return the product of ``left`` and ``right``.

    Args:
        left: Multiplicand, as a number or numeric string.
        right: Multiplier, as a number or numeric string.

    Returns:
        The product of both operands. ``int * int`` stays ``int`` so the
        result keeps exact precision; any float operand yields a ``float``.

    Raises:
        InvalidNumberError: If either operand is empty, non numeric or not a
            finite number.

    Examples:
        >>> multiply(6, 7)
        42
        >>> multiply("2.5", 4)
        10.0
        >>> multiply(-3, 0)
        0
    """
    multiplicand = to_number(left, field="left operand")
    multiplier = to_number(right, field="right operand")
    return multiplicand * multiplier
