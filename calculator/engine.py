"""Motor de cálculo puro da calculadora.

Responsabilidade única: aplicar operações aritméticas sobre números e
sinalizar violações de invariantes (divisão por zero). Não conhece consola,
validação de texto nem qualquer detalhe de transporte, pelo que pode ser
reutilizado por outras interfaces.
"""

from __future__ import annotations

from typing import Union

Number = Union[int, float]


class CalculationError(Exception):
    """Erro base do motor de cálculo."""


class DivisionByZeroError(CalculationError):
    """Levantado quando o divisor de uma divisão é zero."""

    def __init__(self, message: str = "Não é possível dividir por zero.") -> None:
        super().__init__(message)


def add(first: Number, second: Number) -> Number:
    """Devolve a soma de dois números."""
    return first + second


def subtract(first: Number, second: Number) -> Number:
    """Devolve a diferença entre dois números."""
    return first - second


def multiply(first: Number, second: Number) -> Number:
    """Devolve o produto de dois números."""
    return first * second


def divide(first: Number, second: Number) -> float:
    """Devolve o quociente de dois números.

    Levanta `DivisionByZeroError` quando o divisor é zero, em vez de
    propagar `ZeroDivisionError`, para que a camada de apresentação possa
    tratar o caso como erro esperado do domínio.
    """
    if second == 0:
        raise DivisionByZeroError()
    return first / second
