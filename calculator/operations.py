"""Operações aritméticas puras usadas pela calculadora de consola.

Este módulo não tem qualquer dependência de I/O, rede ou base de dados, o que
permite validar as regras de cálculo isoladamente da consola.
"""

from __future__ import annotations

from typing import Callable, Tuple

Number = float

DIVISION_BY_ZERO_MESSAGE = "Não é possível dividir por zero."


class DivisionByZeroError(ArithmeticError):
    """Erro de domínio levantado quando o divisor é zero.

    Herda de :class:`ArithmeticError` para que o chamador possa tratar o caso
    de forma controlada em vez de propagar um ``ZeroDivisionError`` nativo.
    """


def add(left: Number, right: Number) -> Number:
    """Devolve a soma de ``left`` com ``right``."""
    return left + right


def subtract(left: Number, right: Number) -> Number:
    """Devolve a diferença entre ``left`` e ``right``."""
    return left - right


def multiply(left: Number, right: Number) -> Number:
    """Devolve o produto de ``left`` por ``right``."""
    return left * right


def divide(left: Number, right: Number) -> Number:
    """Devolve o quociente de ``left`` por ``right``.

    Levanta :class:`DivisionByZeroError` quando ``right`` é zero, garantindo
    que nenhum resultado inválido é devolvido ao chamador.
    """
    if right == 0:
        raise DivisionByZeroError(DIVISION_BY_ZERO_MESSAGE)
    return left / right


OperationHandler = Callable[[Number, Number], Number]

#: Operações suportadas, pela ordem em que são apresentadas no menu.
SUPPORTED_OPERATIONS: Tuple[Tuple[str, str, str, OperationHandler], ...] = (
    ("1", "Adição", "+", add),
    ("2", "Subtração", "-", subtract),
    ("3", "Multiplicação", "*", multiply),
    ("4", "Divisão", "/", divide),
)
