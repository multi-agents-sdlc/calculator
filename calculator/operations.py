"""Regras aritméticas e formatação de resultados."""

from __future__ import annotations

from decimal import Decimal
from typing import Callable, Dict

from calculator.errors import DivisionByZeroError
from calculator.validation import Operation

BinaryOperation = Callable[[Decimal, Decimal], Decimal]


def add(left: Decimal, right: Decimal) -> Decimal:
    """Soma de dois operandos."""
    return left + right


def subtract(left: Decimal, right: Decimal) -> Decimal:
    """Diferença entre dois operandos."""
    return left - right


def multiply(left: Decimal, right: Decimal) -> Decimal:
    """Produto de dois operandos."""
    return left * right


def divide(left: Decimal, right: Decimal) -> Decimal:
    """Quociente entre dois operandos.

    Raises:
        DivisionByZeroError: quando o divisor é zero.
    """
    if right == 0:
        raise DivisionByZeroError()
    return left / right


BINARY_OPERATIONS: Dict[Operation, BinaryOperation] = {
    Operation.ADD: add,
    Operation.SUBTRACT: subtract,
    Operation.MULTIPLY: multiply,
    Operation.DIVIDE: divide,
}


def calculate(operation: Operation, left: Decimal, right: Decimal) -> Decimal:
    """Aplica ``operation`` a ``left`` e ``right``.

    Raises:
        DivisionByZeroError: em divisões com divisor zero.
        ValueError: se a operação não estiver registada (erro de programação).
    """
    try:
        handler = BINARY_OPERATIONS[operation]
    except KeyError:
        raise ValueError(f"Operação não suportada: {operation!r}") from None
    return handler(left, right)


def format_number(value: Decimal) -> str:
    """Formata um ``Decimal`` sem notação científica nem zeros inúteis.

    ``Decimal("10.500")`` -> ``"10.5"``, ``Decimal("10")`` -> ``"10"``.
    """
    if value == 0:
        return "0"
    text = format(value, "f")
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return text
