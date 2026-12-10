"""Operações aritméticas puras da calculadora.

O módulo apenas calcula e devolve resultados: não lê ``input``, não faz
``print`` e não guarda estado global, pelo que a importação não tem
efeitos secundários e cada função pode ser testada isoladamente.

Limitação conhecida: os cálculos usam aritmética de vírgula flutuante
binária nativa (``int``/``float``). Alguns decimais não têm representação
exata (por exemplo ``0.1 + 0.2 != 0.3``). Este comportamento é aceitável
no âmbito atual e só deve ser substituído por ``decimal.Decimal`` caso
exista um requisito explícito de exatidão decimal.
"""

from __future__ import annotations

from typing import Union

__all__ = [
    "CalculatorError",
    "DivisionByZeroError",
    "add",
    "subtract",
    "multiply",
    "divide",
]

Number = Union[int, float]


class CalculatorError(Exception):
    """Base para os erros de domínio da calculadora."""


class DivisionByZeroError(CalculatorError):
    """Levantado quando o divisor de uma divisão é zero."""

    def __init__(self, message: str = "divisão por zero") -> None:
        super().__init__(message)


def add(a: Number, b: Number) -> Number:
    """Devolve ``a + b``.

    >>> add(2, 3)
    5
    """
    return a + b


def subtract(a: Number, b: Number) -> Number:
    """Devolve ``a - b``.

    >>> subtract(10, 4)
    6
    """
    return a - b


def multiply(a: Number, b: Number) -> Number:
    """Devolve ``a * b``.

    >>> multiply(-2.5, 4)
    -10.0
    """
    return a * b


def divide(a: Number, b: Number) -> Number:
    """Devolve ``a / b`` (divisão real).

    Levanta :class:`DivisionByZeroError` quando ``b`` é zero (``0``,
    ``0.0`` ou ``-0.0``) em vez de propagar ``ZeroDivisionError``.

    >>> divide(8, 2)
    4.0
    >>> divide(5, 0)
    Traceback (most recent call last):
        ...
    calculator.operations.DivisionByZeroError: divisão por zero
    """
    if b == 0:
        raise DivisionByZeroError()
    return a / b
