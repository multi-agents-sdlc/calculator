"""Operações aritméticas da calculadora de consola.

Este módulo concentra as regras de cálculo e não conhece a consola nem
qualquer outro transporte, para poder ser reutilizado e testado isoladamente.
"""

from __future__ import annotations

from typing import Callable, Dict


class CalculatorError(ValueError):
    """Erro de domínio com uma mensagem segura para apresentar ao utilizador."""


def add(left: float, right: float) -> float:
    """Devolve a soma de ``left`` com ``right``."""
    return left + right


def subtract(left: float, right: float) -> float:
    """Devolve a diferença entre ``left`` e ``right``."""
    return left - right


def multiply(left: float, right: float) -> float:
    """Devolve o produto de ``left`` por ``right``."""
    return left * right


def divide(left: float, right: float) -> float:
    """Devolve o quociente de ``left`` por ``right``.

    Levanta :class:`CalculatorError` quando o divisor é zero, para que a
    consola apresente uma mensagem clara em vez de um traceback.
    """
    if right == 0:
        raise CalculatorError("divisão por zero não é permitida")
    return left / right


OPERATIONS: Dict[str, Callable[[float, float], float]] = {
    "+": add,
    "-": subtract,
    "*": multiply,
    "/": divide,
}

SUPPORTED_OPERATORS: "tuple[str, ...]" = tuple(OPERATIONS)


def calculate(operator: str, left: float, right: float) -> float:
    """Aplica ``operator`` a ``left`` e ``right``, validando o operador."""
    try:
        operation = OPERATIONS[operator]
    except KeyError:
        supported = ", ".join(SUPPORTED_OPERATORS)
        raise CalculatorError(
            f"operador {operator!r} não suportado; operadores suportados: {supported}"
        ) from None
    return operation(left, right)
