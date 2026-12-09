"""Motor de cálculo da aplicação de consola.

Este módulo contém exclusivamente funções puras: não lê da consola, não
escreve em ficheiros e não depende de base de dados, rede ou autenticação.
Toda a validação de operandos vive aqui para poder ser testada sem UI.
"""

from __future__ import annotations

import math
from typing import Union

Number = Union[int, float]


class CalculatorError(ValueError):
    """Erro base do motor de cálculo."""


class InvalidOperandError(CalculatorError):
    """O valor recebido não representa um número finito utilizável."""


class DivisionByZeroError(CalculatorError):
    """Tentativa de divisão por zero (operador indefinido)."""


def _require_finite_number(value: object, name: str = "operando") -> Number:
    """Garante que ``value`` é um número finito (``bool`` não conta)."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise InvalidOperandError(
            f"{name} deve ser um número, recebido {value!r}"
        )
    if isinstance(value, float) and not math.isfinite(value):
        raise InvalidOperandError(
            f"{name} deve ser um número finito, recebido {value!r}"
        )
    return value


def parse_number(raw: str) -> Number:
    """Converte texto introduzido pelo utilizador num número.

    Aceita inteiros (``"42"``, ``"-7"``) e decimais (``"3.5"``, ``"1e3"``).
    Levanta :class:`InvalidOperandError` para entradas vazias, não numéricas
    ou não finitas (``nan``/``inf``).
    """
    if raw is None:
        raise InvalidOperandError("nenhum valor foi introduzido")

    text = str(raw).strip()
    if not text:
        raise InvalidOperandError("o valor introduzido está vazio")

    try:
        return int(text)
    except ValueError:
        pass

    try:
        value = float(text)
    except ValueError:
        raise InvalidOperandError(
            f"'{text}' não é um número válido"
        ) from None

    if not math.isfinite(value):
        raise InvalidOperandError(f"'{text}' não é um número finito")

    return value


def format_number(value: Number) -> str:
    """Formata um resultado para apresentação na consola."""
    number = _require_finite_number(value, "resultado")
    if isinstance(number, int):
        return str(number)
    if number.is_integer():
        return str(int(number))
    return format(number, ".12g")


def add(left: Number, right: Number) -> Number:
    """Devolve a soma de ``left`` e ``right``."""
    return _require_finite_number(left) + _require_finite_number(right)


def subtract(left: Number, right: Number) -> Number:
    """Devolve a diferença entre ``left`` e ``right``."""
    return _require_finite_number(left) - _require_finite_number(right)


def multiply(left: Number, right: Number) -> Number:
    """Devolve o produto de ``left`` por ``right``."""
    return _require_finite_number(left) * _require_finite_number(right)


def divide(dividend: Number, divisor: Number) -> float:
    """Devolve o quociente de ``dividend`` por ``divisor``.

    Levanta :class:`DivisionByZeroError` quando o divisor é zero, em vez de
    produzir um resultado inválido ou uma exceção não tratada.
    """
    numerator = _require_finite_number(dividend, "dividendo")
    denominator = _require_finite_number(divisor, "divisor")

    if denominator == 0:
        raise DivisionByZeroError("não é possível dividir por zero")

    return numerator / denominator
