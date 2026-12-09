"""Motor de cálculo da calculadora de consola.

Este módulo contém apenas operações aritméticas puras, sem qualquer
dependência de entrada/saída, para que possa ser reutilizado por outros
transportes (consola, API, testes) sem alterações.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Callable

DIVISION_BY_ZERO_MESSAGE = "Erro: não é possível dividir por zero."


class DivisionByZeroError(ZeroDivisionError):
    """Erro de negócio levantado quando o divisor de uma divisão é zero."""

    def __init__(self, message: str = DIVISION_BY_ZERO_MESSAGE) -> None:
        super().__init__(message)


def add(left: float, right: float) -> float:
    """Soma dois operandos."""
    return left + right


def subtract(left: float, right: float) -> float:
    """Subtrai ``right`` a ``left``."""
    return left - right


def multiply(left: float, right: float) -> float:
    """Multiplica dois operandos."""
    return left * right


def divide(left: float, right: float) -> float:
    """Divide ``left`` por ``right``.

    Levanta :class:`DivisionByZeroError` quando o divisor é zero, para que a
    apresentação possa mostrar uma mensagem clara em vez de um resultado
    inválido.
    """
    if right == 0:
        raise DivisionByZeroError()
    return left / right


def format_number(value: float) -> str:
    """Formata um resultado sem ruído de vírgula flutuante.

    >>> format_number(5.0)
    '5'
    >>> format_number(0.1 + 0.2)
    '0.3'
    """
    if not math.isfinite(value):
        return str(value)
    rounded = round(value, 10)
    if rounded != 0 and abs(rounded) >= 1e16:
        return f"{rounded:g}"
    if rounded == int(rounded):
        return str(int(rounded))
    return repr(rounded)


@dataclass(frozen=True)
class Operation:
    """Operação aritmética selecionável no menu."""

    key: str
    label: str
    compute: Callable[[float, float], float]


OPERATIONS: dict[str, Operation] = {
    "1": Operation(key="1", label="Adição", compute=add),
    "2": Operation(key="2", label="Subtração", compute=subtract),
    "3": Operation(key="3", label="Multiplicação", compute=multiply),
    "4": Operation(key="4", label="Divisão", compute=divide),
}

__all__ = [
    "DIVISION_BY_ZERO_MESSAGE",
    "OPERATIONS",
    "DivisionByZeroError",
    "Operation",
    "add",
    "divide",
    "format_number",
    "multiply",
    "subtract",
]
