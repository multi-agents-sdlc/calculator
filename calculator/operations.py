"""Operações aritméticas e registo usado pelo menu da consola.

Este módulo é puro: não lê nem escreve na consola, o que permite testar as
regras de cálculo sem qualquer infraestrutura.
"""

from dataclasses import dataclass
from typing import Callable, Dict, Tuple

from .errors import DivisionByZeroError

Number = float


def add(left: Number, right: Number) -> Number:
    """Devolve a soma de dois números."""
    return left + right


def subtract(left: Number, right: Number) -> Number:
    """Devolve a diferença entre dois números."""
    return left - right


def multiply(left: Number, right: Number) -> Number:
    """Devolve o produto de dois números."""
    return left * right


def divide(left: Number, right: Number) -> Number:
    """Devolve o quociente, recusando divisores nulos."""
    if right == 0:
        raise DivisionByZeroError()
    return left / right


@dataclass(frozen=True)
class Operation:
    """Descrição de uma operação apresentável no menu."""

    key: str
    label: str
    symbol: str
    compute: Callable[[Number, Number], Number]
    first_operand_label: str = "primeiro número"
    second_operand_label: str = "segundo número"


EXIT_KEY = "5"
EXIT_LABEL = "Sair"

OPERATIONS: Tuple[Operation, ...] = (
    Operation("1", "Adição", "+", add),
    Operation("2", "Subtração", "-", subtract),
    Operation("3", "Multiplicação", "*", multiply),
    Operation("4", "Divisão", "/", divide, "dividendo", "divisor"),
)

OPERATIONS_BY_KEY: Dict[str, Operation] = {
    operation.key: operation for operation in OPERATIONS
}

# Chaves aceites no menu (operações + saída).
OPTION_KEYS: Tuple[str, ...] = tuple(
    operation.key for operation in OPERATIONS
) + (EXIT_KEY,)
