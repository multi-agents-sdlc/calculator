"""Operações aritméticas puras.

Este módulo não faz I/O, não imprime nada e não depende da CLI: cada função
recebe dois números (``int`` ou ``float``) e devolve o resultado numérico,
o que permite testes unitários isolados.

Example:
    >>> add(2, 3)
    5
    >>> subtract(7, 10)
    -3
    >>> multiply(4, 2.5)
    10.0
    >>> divide(9, 3)
    3.0
"""

from __future__ import annotations

from numbers import Real
from typing import Tuple, Union

Numeric = Union[int, float]

__all__ = [
    "DivisionByZeroError",
    "Numeric",
    "add",
    "subtract",
    "multiply",
    "divide",
]


class DivisionByZeroError(ZeroDivisionError):
    """Erro de domínio levantado quando o divisor é zero.

    Herda de :class:`ZeroDivisionError` para que código que já trate o erro
    genérico continue a funcionar, mas identifica explicitamente a regra de
    domínio violada.
    """

    def __init__(self, message: str = "Não é possível dividir por zero.") -> None:
        super().__init__(message)


def _validate(value: object, field: str) -> Numeric:
    """Garante que ``value`` é um número, sem efeitos colaterais."""
    if not isinstance(value, Real):
        raise TypeError(
            f"O {field} deve ser um número (int ou float); "
            f"recebido {type(value).__name__}."
        )
    return value  # type: ignore[return-value]


def _operands(a: object, b: object) -> Tuple[Numeric, Numeric]:
    return _validate(a, "primeiro operando"), _validate(b, "segundo operando")


def add(a: Numeric, b: Numeric) -> Numeric:
    """Devolve a soma de ``a`` com ``b``."""
    left, right = _operands(a, b)
    return left + right


def subtract(a: Numeric, b: Numeric) -> Numeric:
    """Devolve a diferença entre ``a`` e ``b`` (``a - b``)."""
    left, right = _operands(a, b)
    return left - right


def multiply(a: Numeric, b: Numeric) -> Numeric:
    """Devolve o produto de ``a`` por ``b``."""
    left, right = _operands(a, b)
    return left * right


def divide(a: Numeric, b: Numeric) -> Numeric:
    """Devolve o quociente de ``a`` por ``b``.

    Raises:
        DivisionByZeroError: quando ``b`` é zero.
    """
    left, right = _operands(a, b)
    if right == 0:
        raise DivisionByZeroError()
    return left / right
