"""Operações aritméticas da calculadora.

Contrato das operações:

- Aceitam números inteiros, números flutuantes e texto numérico (o formato em
  que a calculadora recebe dados de um formulário ou da linha de comandos),
  como ``"2"``, ``" 2.5 "`` ou ``"-0.75"``.
- Devolvem sempre o resultado como ``float``.
- Entradas vazias, não numéricas ou operações impossíveis (dividir por zero)
  levantam :class:`calculator.errors.CalculatorError` com uma mensagem de erro
  pronta a apresentar ao utilizador.
"""

from __future__ import annotations

import math
import numbers
from typing import Any

from .errors import CalculatorError

__all__ = ["divide", "to_number"]


def to_number(value: Any, *, field: str = "número") -> float:
    """Converte ``value`` num ``float`` validado.

    Args:
        value: valor recebido do exterior (número, texto numérico ou ``None``).
        field: nome do campo usado nas mensagens de erro (ex.: ``"divisor"``).

    Raises:
        CalculatorError: se o valor estiver vazio, não for numérico ou não for
            um número finito.
    """
    if value is None:
        raise CalculatorError(f"Introduza um {field} válido: o campo está vazio.")

    # ``bool`` é subclasse de ``int`` mas não representa uma quantidade.
    if isinstance(value, bool):
        raise CalculatorError(f"Introduza um {field} válido: '{value}' não é um número.")

    if isinstance(value, numbers.Real):
        number = float(value)
    else:
        text = str(value).strip()
        if not text:
            raise CalculatorError(f"Introduza um {field} válido: o campo está vazio.")
        try:
            number = float(text)
        except (TypeError, ValueError):
            raise CalculatorError(
                f"Introduza um {field} válido: '{text}' não é um número."
            ) from None

    if math.isnan(number) or math.isinf(number):
        raise CalculatorError(f"Introduza um {field} válido: o valor não é finito.")

    return number


def divide(dividend: Any, divisor: Any) -> float:
    """Divide ``dividend`` por ``divisor`` e devolve o quociente.

    Args:
        dividend: numerador (número, texto numérico ou ``None``).
        divisor: divisor (número, texto numérico ou ``None``).

    Returns:
        O quociente entre os dois números, como ``float``.

    Raises:
        CalculatorError: se alguma entrada for vazia/não numérica ou se o
            divisor for zero, com a mensagem de erro a apresentar ao utilizador.
    """
    numerator = to_number(dividend, field="numerador")
    denominator = to_number(divisor, field="divisor")

    if denominator == 0:
        raise CalculatorError("Não é possível dividir por zero.")

    return numerator / denominator
