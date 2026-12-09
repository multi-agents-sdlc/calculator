"""Domínio da calculadora: operações suportadas e cálculo puro.

Este módulo não conhece consola, ficheiros ou rede, pelo que pode ser testado
de forma isolada.
"""

from __future__ import annotations

import math
from enum import Enum
from typing import Union

from .errors import DivisionByZeroError

Number = Union[int, float]


class Operation(Enum):
    """Operações aritméticas suportadas pela aplicação."""

    ADDITION = "+"
    SUBTRACTION = "-"
    MULTIPLICATION = "*"
    DIVISION = "/"

    @property
    def symbol(self) -> str:
        """Símbolo mostrado ao utilizador (``+``, ``-``, ``*``, ``/``)."""
        return self.value

    @property
    def label(self) -> str:
        """Nome legível da operação, usado no menu."""
        return _LABELS[self]


_LABELS = {
    Operation.ADDITION: "Adição",
    Operation.SUBTRACTION: "Subtração",
    Operation.MULTIPLICATION: "Multiplicação",
    Operation.DIVISION: "Divisão",
}


def apply(operation: Operation, left: Number, right: Number) -> float:
    """Calcula ``left <operation> right``.

    Levanta :class:`DivisionByZeroError` quando o divisor é zero, em vez de
    deixar propagar um ``ZeroDivisionError`` genérico.
    """
    if operation is Operation.ADDITION:
        return left + right
    if operation is Operation.SUBTRACTION:
        return left - right
    if operation is Operation.MULTIPLICATION:
        return left * right
    if operation is Operation.DIVISION:
        if right == 0:
            raise DivisionByZeroError(
                "Não é possível dividir por zero. "
                "Introduza um divisor diferente de zero."
            )
        return left / right
    raise ValueError(f"Operação não suportada: {operation!r}")


def format_number(value: Number) -> str:
    """Formata um número para apresentação na consola.

    Remove o ruído típico de vírgula flutuante (``0.1 + 0.2``) e evita mostrar
    ``5.0`` quando o resultado é inteiro.
    """
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise TypeError(f"Esperado int ou float, recebido {type(value).__name__}")
    numeric = float(value)
    if not math.isfinite(numeric):
        raise ValueError("Não é possível formatar um número não finito.")

    rounded = round(numeric, 10)
    if rounded == int(rounded) and abs(rounded) < 1e16:
        return str(int(rounded))

    text = f"{rounded:.10f}".rstrip("0").rstrip(".")
    return text or "0"
