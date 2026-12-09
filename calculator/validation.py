"""Validação das entradas do utilizador.

Este módulo não conhece ``input``/``print``: converte texto em valores de
domínio (``Decimal``, :class:`Operation`) ou rejeita-o com um erro de
mensagem clara. Assim a validação é testável sem consola.
"""

from __future__ import annotations

from decimal import Decimal, InvalidOperation
from enum import Enum
from typing import Dict, FrozenSet, Optional

from calculator.errors import InvalidOperandError, InvalidOperatorError


class Operation(Enum):
    """Operações aritméticas suportadas, com o respetivo símbolo."""

    ADD = "+"
    SUBTRACT = "-"
    MULTIPLY = "*"
    DIVIDE = "/"

    @property
    def label(self) -> str:
        """Nome legível da operação, em português."""
        return OPERATION_LABELS[self]

    @property
    def symbol(self) -> str:
        """Símbolo usado na expressão apresentada ao utilizador."""
        return self.value


OPERATION_LABELS: Dict[Operation, str] = {
    Operation.ADD: "adição",
    Operation.SUBTRACT: "subtração",
    Operation.MULTIPLY: "multiplicação",
    Operation.DIVIDE: "divisão",
}

# Escolhas numéricas do menu (1-4) e símbolos aceites (+, -, *, /).
OPERATION_BY_MENU_NUMBER: Dict[str, Operation] = {
    "1": Operation.ADD,
    "2": Operation.SUBTRACT,
    "3": Operation.MULTIPLY,
    "4": Operation.DIVIDE,
}
OPERATION_BY_SYMBOL: Dict[str, Operation] = {
    operation.symbol: operation for operation in Operation
}

# A opção 5 termina a aplicação sem executar operações pendentes.
EXIT_MENU_NUMBER = "5"
EXIT_KEYWORDS: FrozenSet[str] = frozenset({"5", "s", "sair", "exit"})


def parse_operand(raw: Optional[str]) -> Decimal:
    """Converte a entrada do utilizador num operando numérico.

    Aceita inteiros, decimais com ponto e valores negativos (``12``,
    ``3.5``, ``-7``). Rejeita texto vazio, não numérico, espaços apenas e
    valores não finitos (``NaN``, ``Infinity``).

    Raises:
        InvalidOperandError: se o texto não representar um número válido.
    """
    text = "" if raw is None else raw.strip()
    if not text:
        raise InvalidOperandError(raw)

    try:
        value = Decimal(text)
    except (InvalidOperation, ValueError):
        raise InvalidOperandError(raw) from None

    if not value.is_finite():
        raise InvalidOperandError(raw)

    return value


def parse_operation(raw: Optional[str]) -> Optional[Operation]:
    """Valida a opção escolhida no menu.

    Aceita o número do menu (``1``-``4``) ou o símbolo da operação
    (``+``, ``-``, ``*``, ``/``).

    Returns:
        A :class:`Operation` correspondente, ou ``None`` quando a escolha
        é a opção de saída.

    Raises:
        InvalidOperatorError: se a escolha não for uma operação válida nem
            a opção de saída.
    """
    text = "" if raw is None else raw.strip()
    key = text.lower()
    if not key:
        raise InvalidOperatorError(raw)

    if key in EXIT_KEYWORDS:
        return None

    operation = OPERATION_BY_MENU_NUMBER.get(key)
    if operation is not None:
        return operation

    operation = OPERATION_BY_SYMBOL.get(key)
    if operation is not None:
        return operation

    raise InvalidOperatorError(raw)
