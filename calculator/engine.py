"""Camada de cálculo da calculadora.

Este módulo é puro: não conhece a consola, não faz I/O e não guarda estado.
Expõe as quatro operações aritméticas, um dispatcher (`calculate`) e helpers
de parsing/formatação que qualquer interface (CLI, testes, futuros clientes)
pode reutilizar.

Decisões relevantes:

* Os operandos são normalizados para ``Decimal`` para evitar artefactos de
  vírgula flutuante (``0.1 + 0.2 == 0.3`` em vez de ``0.30000000000000004``).
* A divisão por zero é rejeitada com :class:`DivisionByZeroError`, um erro de
  domínio controlado — nunca é devolvido um resultado inválido.
* Entradas não numéricas ou não finitas (``nan``, ``inf``) produzem
  :class:`InvalidOperandError`.
"""

from __future__ import annotations

from decimal import Decimal, DecimalException, ROUND_HALF_UP, localcontext
from enum import Enum
import math
from typing import Union

__all__ = [
    "CalculationError",
    "InvalidOperandError",
    "DivisionByZeroError",
    "UnknownOperationError",
    "Operation",
    "OPERATION_LABELS",
    "MAX_DECIMAL_PLACES",
    "parse_operand",
    "format_result",
    "add",
    "subtract",
    "multiply",
    "divide",
    "calculate",
]

#: Operando aceite pelo motor. ``str`` é aceite para permitir reutilização
#: direta a partir de input de consola, ficheiros de configuração, etc.
Number = Union[int, float, Decimal, str]

#: Casas decimais máximas mostradas ao utilizador (arredondamento half-up).
MAX_DECIMAL_PLACES = 10


class CalculationError(ValueError):
    """Base para todos os erros de domínio do motor de cálculo."""


class InvalidOperandError(CalculationError):
    """O operando não representa um número finito válido."""

    def __init__(self, value: object) -> None:
        super().__init__(f"'{value}' não é um número válido.")
        self.value = value


class DivisionByZeroError(CalculationError):
    """Tentativa de divisão por zero — operação rejeitada."""

    def __init__(self, message: str = "Não é possível dividir por zero.") -> None:
        super().__init__(message)


class UnknownOperationError(CalculationError):
    """Operação pedida ao dispatcher não existe."""

    def __init__(self, operation: object) -> None:
        super().__init__(f"Operação desconhecida: '{operation}'.")
        self.operation = operation


class Operation(str, Enum):
    """Operações suportadas pelo motor."""

    ADD = "add"
    SUBTRACT = "subtract"
    MULTIPLY = "multiply"
    DIVIDE = "divide"


#: Rótulos apresentáveis por operação (reutilizados pela consola).
OPERATION_LABELS = {
    Operation.ADD: "Adição",
    Operation.SUBTRACT: "Subtração",
    Operation.MULTIPLY: "Multiplicação",
    Operation.DIVIDE: "Divisão",
}


def _parse_text(text: str) -> Decimal:
    """Converte texto em ``Decimal`` aceitando vírgula como separador decimal."""

    cleaned = text.strip()
    if not cleaned:
        raise InvalidOperandError(text)
    if "," in cleaned and "." not in cleaned:
        cleaned = cleaned.replace(",", ".")
    try:
        return Decimal(cleaned)
    except (DecimalException, ValueError):
        raise InvalidOperandError(text) from None


def _coerce(value: Number) -> Decimal:
    """Normaliza qualquer operando aceite para ``Decimal`` finito."""

    if isinstance(value, Decimal):
        result = value
    elif isinstance(value, bool):
        # ``bool`` é subclasse de ``int``; recusar evita somar True + 1.
        raise InvalidOperandError(value)
    elif isinstance(value, int):
        result = Decimal(value)
    elif isinstance(value, float):
        if not math.isfinite(value):
            raise InvalidOperandError(value)
        result = Decimal(repr(value))
    elif isinstance(value, str):
        result = _parse_text(value)
    else:
        raise InvalidOperandError(value)

    if not result.is_finite():
        raise InvalidOperandError(value)
    return result


def parse_operand(raw: str) -> Decimal:
    """Valida e converte um operando vindo da interface.

    Args:
        raw: Texto introduzido pelo utilizador (ex.: ``" 12"``, ``"3,5"``).

    Returns:
        O valor numérico correspondente.

    Raises:
        InvalidOperandError: Se o texto estiver vazio, não for numérico ou
            não for finito.
    """

    return _coerce(raw)


def format_result(value: Number) -> str:
    """Formata um resultado para apresentação na consola.

    Remove zeros à direita e limita a ``MAX_DECIMAL_PLACES`` casas decimais,
    sem notação científica.
    """

    number = _coerce(value)
    if number == 0:
        return "0"

    rounded = _round_for_display(number)
    text = format(rounded, "f")
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return text or "0"


def _round_for_display(number: Decimal) -> Decimal:
    exponent = Decimal(1).scaleb(-MAX_DECIMAL_PLACES)
    # Precisão suficiente para quantizar inteiros grandes sem perder dígitos.
    precision = max(28, number.adjusted() + MAX_DECIMAL_PLACES + 2)
    with localcontext() as ctx:
        ctx.prec = precision
        try:
            return number.quantize(exponent, rounding=ROUND_HALF_UP)
        except DecimalException:  # pragma: no cover - proteção defensiva
            return number


def add(left: Number, right: Number) -> Decimal:
    """Devolve a soma de ``left`` e ``right``."""

    return _coerce(left) + _coerce(right)


def subtract(left: Number, right: Number) -> Decimal:
    """Devolve a diferença entre ``left`` e ``right``."""

    return _coerce(left) - _coerce(right)


def multiply(left: Number, right: Number) -> Decimal:
    """Devolve o produto de ``left`` por ``right``."""

    return _coerce(left) * _coerce(right)


def divide(left: Number, right: Number) -> Decimal:
    """Devolve o quociente de ``left`` por ``right``.

    Raises:
        DivisionByZeroError: Se ``right`` for zero (a operação é rejeitada e
            nenhum resultado é devolvido).
        CalculationError: Se o cálculo exceder os limites representáveis.
    """

    dividend = _coerce(left)
    divisor = _coerce(right)
    if divisor == 0:
        raise DivisionByZeroError()
    try:
        return dividend / divisor
    except DecimalException as exc:  # pragma: no cover - proteção defensiva
        raise CalculationError(f"Operação inválida: {exc}") from None


_OPERATIONS = {
    Operation.ADD: add,
    Operation.SUBTRACT: subtract,
    Operation.MULTIPLY: multiply,
    Operation.DIVIDE: divide,
}


def calculate(operation: Union[Operation, str], left: Number, right: Number) -> Decimal:
    """Executa ``operation`` sobre dois operandos.

    Ponto único de entrada para reutilização pela interface de consola.

    Raises:
        UnknownOperationError: Se ``operation`` não for suportada.
        DivisionByZeroError: Se a divisão tiver divisor zero.
        InvalidOperandError: Se algum operando não for numérico.
    """

    try:
        resolved = operation if isinstance(operation, Operation) else Operation(operation)
    except ValueError:
        raise UnknownOperationError(operation) from None

    return _OPERATIONS[resolved](left, right)
