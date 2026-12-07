"""Operações matemáticas da calculadora.

Regras de domínio explícitas e sem dependências de framework. Cada operação
valida o próprio input através de :func:`calculator.validation.parse_number`.
"""

from __future__ import annotations

import math

from .errors import DomainError
from .validation import NumberInput, parse_number

NEGATIVE_SQRT_MESSAGE = (
    "Não é possível calcular a raiz quadrada de um número negativo."
)


def square_root(value: NumberInput) -> float:
    """Calcula a raiz quadrada de ``value``.

    Args:
        value: número inteiro, flutuante ou texto numérico não negativo.

    Returns:
        A raiz quadrada de ``value`` como ``float``.

    Raises:
        InvalidInputError: se a entrada for vazia, booleana, não numérica ou
            não finita.
        DomainError: se ``value`` for negativo.
    """
    number = parse_number(value)

    if number < 0:
        raise DomainError(NEGATIVE_SQRT_MESSAGE)

    return math.sqrt(number)
