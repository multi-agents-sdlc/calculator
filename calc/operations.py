"""Registo das operações aritméticas suportadas pela calculadora.

Este módulo define o contrato das funções de cálculo (``Operation``) e os nomes
aceites para cada operação. As implementações aritméticas pertencem a uma
tarefa dependente; até lá cada operação lança ``NotImplementedError`` e a CLI
apresenta uma mensagem de erro controlada.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable

Number = int | float
Calculation = Callable[[Number, Number], Number]


class UnknownOperationError(ValueError):
    """A operação indicada pelo utilizador não é reconhecida."""

    def __init__(self, operation: str) -> None:
        self.operation = operation
        super().__init__(
            f"operação inválida: '{operation}'. "
            f"Operações válidas: {describe_operations()}."
        )


def _pending(name: str) -> Calculation:
    """Cria a implementação provisória de uma operação ainda não implementada."""

    def calculate(left: Number, right: Number) -> Number:
        raise NotImplementedError(f"a operação '{name}' ainda não está implementada")

    return calculate


@dataclass(frozen=True)
class Operation:
    """Operação aritmética: nome canónico, sinónimos aceites e função de cálculo."""

    name: str
    aliases: tuple[str, ...]
    calculate: Calculation

    @property
    def keywords(self) -> tuple[str, ...]:
        return (self.name, *self.aliases)


OPERATIONS: tuple[Operation, ...] = (
    Operation("adição", ("adicao", "soma", "somar", "add", "+"), _pending("adição")),
    Operation(
        "subtração",
        ("subtracao", "subtrair", "sub", "-"),
        _pending("subtração"),
    ),
    Operation(
        "multiplicação",
        ("multiplicacao", "multiplicar", "mul", "x", "*"),
        _pending("multiplicação"),
    ),
    Operation("divisão", ("divisao", "dividir", "div", "/"), _pending("divisão")),
)


def _normalize(text: str) -> str:
    return text.strip().casefold()


def find_operation(text: str) -> Operation | None:
    """Devolve a operação correspondente ao texto, ou ``None`` se for desconhecida."""

    normalized = _normalize(text)
    if not normalized:
        return None
    for operation in OPERATIONS:
        if normalized in (_normalize(keyword) for keyword in operation.keywords):
            return operation
    return None


def resolve_operation(text: str) -> Operation:
    """Como :func:`find_operation` mas lança ``UnknownOperationError``."""

    operation = find_operation(text)
    if operation is None:
        raise UnknownOperationError(text.strip())
    return operation


def operation_names() -> tuple[str, ...]:
    """Nomes canónicos das operações suportadas, pela ordem de apresentação."""

    return tuple(operation.name for operation in OPERATIONS)


def describe_operations() -> str:
    """Lista legível das operações suportadas, para prompts e mensagens de erro."""

    return ", ".join(operation_names())
