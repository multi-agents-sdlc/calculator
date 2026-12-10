"""Operações aritméticas puras.

Este módulo não conhece menus, `input()` nem `print()`: recebe números e devolve
números (ou levanta erro de domínio), o que o torna trivial de testar e de
reutilizar com outro interface.
"""

from __future__ import annotations

from .errors import DivisionByZeroError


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

    Levanta ``DivisionByZeroError`` quando ``right`` é zero, para que a camada
    de apresentação mostre uma mensagem de erro em vez de propagar um
    ``ZeroDivisionError`` com stack trace.
    """
    if right == 0:
        raise DivisionByZeroError()
    return left / right
