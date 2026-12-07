"""Operações matemáticas básicas da calculadora.

Este módulo não conhece interface (CLI/HTTP): expõe funções puras que validam
os argumentos e devolvem ``float`` ou levantam ``CalculatorError``/``DomainError``.
"""

from __future__ import annotations

import math
from typing import Union

from .errors import CalculatorError, DomainError

Number = Union[int, float]
NumberLike = Union[int, float, str, None]


def to_number(value: NumberLike, field: str = "valor") -> float:
    """Converte ``value`` num ``float`` finito.

    Aceita inteiros, floats e strings numéricas (o que a UI recolhe do
    utilizador). Rejeita ``None``, strings vazias, booleanos, ``NaN`` e
    infinitos com :class:`CalculatorError`.
    """
    if isinstance(value, bool):
        raise CalculatorError(f"O {field} tem de ser um número, não um booleano.")

    if value is None:
        raise CalculatorError(f"O {field} é obrigatório e não foi preenchido.")

    if isinstance(value, str):
        text = value.strip()
        if not text:
            raise CalculatorError(f"O {field} é obrigatório e não foi preenchido.")
        try:
            number = float(text)
        except ValueError:
            raise CalculatorError(f"O {field} «{value}» não é um número válido.") from None
    elif isinstance(value, (int, float)):
        number = float(value)
    else:
        raise CalculatorError(
            f"O {field} tem de ser um número (recebido `{type(value).__name__}`)."
        )

    if not math.isfinite(number):
        raise CalculatorError(f"O {field} tem de ser um número finito.")
    return number


def square_root(value: NumberLike) -> float:
    """Devolve a raiz quadrada de ``value``.

    Args:
        value: número positivo ou zero (inteiro, float ou string numérica).

    Returns:
        A raiz quadrada como ``float``.

    Raises:
        CalculatorError: se ``value`` não for numérico, estiver vazio ou não
            for finito.
        DomainError: se ``value`` for negativo (raiz real não definida).
    """
    number = to_number(value, "número")

    if number < 0:
        raise DomainError(
            "Não é possível calcular a raiz quadrada de um número negativo "
            f"({number:g})."
        )

    return math.sqrt(number)
