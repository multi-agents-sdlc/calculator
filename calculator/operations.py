"""Regras de cálculo puras, sem qualquer dependência de consola.

Este módulo concentra as operações aritméticas e a descrição do menu. Não lê
entrada nem escreve saída, o que permite testar as regras isoladamente.
"""

from __future__ import annotations

from typing import Callable, NamedTuple, Tuple

from .errors import DivisionByZeroError

OperationFunction = Callable[[float, float], float]


def add(left: float, right: float) -> float:
    """Soma dois números."""
    return left + right


def subtract(left: float, right: float) -> float:
    """Subtrai ``right`` a ``left``."""
    return left - right


def multiply(left: float, right: float) -> float:
    """Multiplica dois números."""
    return left * right


def divide(left: float, right: float) -> float:
    """Divide ``left`` por ``right``, rejeitando divisores nulos."""
    if right == 0:
        raise DivisionByZeroError()
    return left / right


class Operation(NamedTuple):
    """Operação disponível no menu: tecla, rótulo, símbolo e função."""

    key: str
    label: str
    symbol: str
    function: OperationFunction


OPERATIONS: Tuple[Operation, ...] = (
    Operation("1", "Adição", "+", add),
    Operation("2", "Subtração", "-", subtract),
    Operation("3", "Multiplicação", "x", multiply),
    Operation("4", "Divisão", "/", divide),
)

#: Tecla reservada para sair do menu.
EXIT_KEY = "5"


def menu_keys() -> Tuple[str, ...]:
    """Todas as teclas aceites pelo menu (operações + saída)."""
    return tuple(operation.key for operation in OPERATIONS) + (EXIT_KEY,)


def find_operation(key: str) -> Operation | None:
    """Devolve a operação associada a ``key`` ou ``None`` se não existir."""
    normalized = (key or "").strip()
    for operation in OPERATIONS:
        if operation.key == normalized:
            return operation
    return None


def calculate(operation: Operation, left: float, right: float) -> float:
    """Aplica ``operation`` aos dois operandos."""
    return operation.function(left, right)


def format_number(value: float) -> str:
    """Formata um número para leitura na consola, sem ruído de vírgula flutuante."""
    number = float(value)
    if number.is_integer() and abs(number) < 1e16:
        return str(int(number))
    return f"{number:.10g}"
