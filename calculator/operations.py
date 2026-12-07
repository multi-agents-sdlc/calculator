"""Operações matemáticas da calculadora.

Regras de domínio sem dependência de framework ou de I/O, para que
CLI/API possam reutilizar exatamente o mesmo comportamento.
"""

from __future__ import annotations

import math

from .errors import MathDomainError, InvalidInputError
from .parsing import Number, to_number

__all__ = ["sqrt"]


def sqrt(number: object) -> float:
    """Calcula a raiz quadrada de ``number``.

    Aceita inteiros, floats e strings numéricas (ex.: ``"9"``, ``"2.25"``).
    Devolve sempre ``float`` para preservar resultados não inteiros.

    Levanta:
        InvalidInputError: entrada vazia, ausente ou não numérica.
        MathDomainError: número negativo (raiz quadrada não real).
    """
    value: Number = to_number(number, field="número")

    if value < 0:
        raise MathDomainError(
            "Não é possível calcular a raiz quadrada de um número negativo."
        )

    return math.sqrt(value)
