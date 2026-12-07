"""Operações aritméticas básicas da calculadora.

Regras de negócio vivem aqui e não conhecem transporte (CLI/HTTP). Os erros
são levantados como exceções tipadas; a função ``safe_divide`` é o adaptador
conveniente que devolve uma mensagem de erro em vez de propagar a exceção.
"""

from __future__ import annotations

import math
from typing import Union

from .errors import (
    DIVISION_BY_ZERO_MESSAGE,
    CalculatorError,
    DivisionByZeroError,
    InvalidInputError,
)


def to_number(value: object, name: str = "valor") -> float:
    """Converte ``value`` num ``float`` finito.

    Aceita inteiros, floats e strings numéricas (com espaços à volta). Rejeita
    ``None``, strings vazias, ``bool`` (não é um número no domínio), texto não
    numérico, ``NaN`` e infinitos.
    """

    if isinstance(value, bool):
        raise InvalidInputError(f"Erro: {name} inválido. Introduza um número.")

    if isinstance(value, (int, float)):
        number = float(value)
    elif isinstance(value, str):
        text = value.strip()
        if not text:
            raise InvalidInputError(f"Erro: {name} vazio. Introduza um número.")
        try:
            number = float(text)
        except ValueError:
            raise InvalidInputError(
                f"Erro: {name} não numérico. Introduza um número."
            ) from None
    else:
        raise InvalidInputError(f"Erro: {name} inválido. Introduza um número.")

    if not math.isfinite(number):
        raise InvalidInputError(f"Erro: {name} tem de ser um número finito.")

    return number


def divide(dividend: object, divisor: object) -> float:
    """Devolve o quociente de ``dividend`` por ``divisor``.

    Levanta ``InvalidInputError`` quando algum operando é vazio ou não
    numérico e ``DivisionByZeroError`` quando o divisor é zero.
    """

    numerator = to_number(dividend, "dividendo")
    denominator = to_number(divisor, "divisor")

    if denominator == 0:
        raise DivisionByZeroError(DIVISION_BY_ZERO_MESSAGE)

    return numerator / denominator


def safe_divide(dividend: object, divisor: object) -> Union[float, str]:
    """Devolve o quociente ou a mensagem de erro correspondente.

    Pensada para a camada de apresentação: nunca levanta exceções conhecidas
    do domínio, devolvendo texto de erro em vez disso.
    """

    try:
        return divide(dividend, divisor)
    except CalculatorError as error:
        return error.message
