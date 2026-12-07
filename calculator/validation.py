"""Validação e normalização de entradas numéricas.

Toda a entrada externa é tratada como não confiável, independentemente de
validação feita no cliente. Este módulo é a única fronteira que converte texto
em ``float``, garantindo mensagens de erro consistentes.
"""

from __future__ import annotations

import math
from typing import Union

from .errors import InvalidInputError

# int e float são os tipos aceites. ``bool`` é subclasse de ``int`` mas não é um
# número no domínio da calculadora, pelo que é rejeitado explicitamente.
NumberInput = Union[int, float, str]

EMPTY_INPUT_MESSAGE = "Entrada vazia: introduza um número."
NON_NUMERIC_MESSAGE = "Entrada inválida: introduza um número válido."
NON_FINITE_MESSAGE = "Entrada inválida: o número deve ser finito."


def parse_number(value: NumberInput) -> float:
    """Converte ``value`` num ``float`` válido e finito.

    Aceita inteiros, flutuantes e texto numérico (com ou sem espaços à volta).

    Levanta ``InvalidInputError`` quando:
    - o valor é ``None`` ou vazio;
    - o valor é booleano;
    - o texto não representa um número;
    - o número não é finito (NaN ou infinito).
    """
    if value is None:
        raise InvalidInputError(EMPTY_INPUT_MESSAGE)

    if isinstance(value, bool):
        raise InvalidInputError(NON_NUMERIC_MESSAGE)

    if isinstance(value, (int, float)):
        number = float(value)
    elif isinstance(value, str):
        text = value.strip()
        if not text:
            raise InvalidInputError(EMPTY_INPUT_MESSAGE)
        try:
            number = float(text)
        except ValueError as exc:  # texto não numérico
            raise InvalidInputError(NON_NUMERIC_MESSAGE) from exc
    else:
        raise InvalidInputError(NON_NUMERIC_MESSAGE)

    if not math.isfinite(number):
        raise InvalidInputError(NON_FINITE_MESSAGE)

    return number
