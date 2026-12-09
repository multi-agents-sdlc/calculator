"""Operações aritméticas puras e registo das opções do menu."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable

from .errors import DivisionByZeroError

EXIT_KEY = "5"
EXIT_LABEL = "Sair"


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

    Levanta :class:`DivisionByZeroError` quando o divisor é zero (incluindo
    ``-0.0``), garantindo que a invariante vale em qualquer transporte.
    """
    if right == 0:
        raise DivisionByZeroError()
    return left / right


@dataclass(frozen=True)
class Operation:
    """Entrada do menu que representa uma operação aritmética."""

    key: str
    label: str
    symbol: str
    apply: Callable[[float, float], float]

    def compute(self, left: float, right: float) -> float:
        """Aplica a operação, propagando erros de domínio."""
        return self.apply(left, right)


OPERATIONS: tuple[Operation, ...] = (
    Operation(key="1", label="Adição", symbol="+", apply=add),
    Operation(key="2", label="Subtração", symbol="-", apply=subtract),
    Operation(key="3", label="Multiplicação", symbol="*", apply=multiply),
    Operation(key="4", label="Divisão", symbol="/", apply=divide),
)

_OPERATIONS_BY_KEY = {operation.key: operation for operation in OPERATIONS}


def get_operation(key: str) -> Operation | None:
    """Devolve a operação associada à opção do menu, ou ``None``.

    ``None`` significa "não é uma operação aritmética": pode ser a opção de
    saída ou uma opção inválida — o CLI distingue os dois casos.
    """
    return _OPERATIONS_BY_KEY.get(key.strip())


def is_exit_option(key: str) -> bool:
    """Indica se a opção corresponde ao pedido de saída."""
    return key.strip() == EXIT_KEY
