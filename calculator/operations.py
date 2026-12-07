"""Operações aritméticas suportadas pela calculadora.

O domínio recebe apenas números já convertidos. A conversão de texto e a
validação de entradas do utilizador vivem na fronteira (``calculator.validation``).
"""

from __future__ import annotations

import math
from numbers import Real
from typing import Union

Number = Union[int, float]

__all__ = ["add"]


def add(a: Number, b: Number) -> Number:
    """Soma dois números.

    Args:
        a: primeira parcela (``int`` ou ``float``).
        b: segunda parcela (``int`` ou ``float``).

    Returns:
        O resultado de ``a + b``. Se ambas as parcelas forem inteiras o
        resultado é um ``int``; caso contrário é um ``float``.

    Raises:
        TypeError: se algum argumento não for um número (inclui ``str``,
            ``None`` e ``bool``).
        ValueError: se algum argumento não for um número finito
            (``NaN`` ou infinito).
    """

    left = _require_number(a, "primeira parcela")
    right = _require_number(b, "segunda parcela")
    return left + right


def _require_number(value: object, label: str) -> Number:
    """Garante que ``value`` é um número finito antes de o usar."""

    if isinstance(value, bool) or not isinstance(value, Real):
        raise TypeError(
            f"A {label} tem de ser um número (int ou float); "
            f"recebido {type(value).__name__}."
        )

    if not math.isfinite(float(value)):
        raise ValueError(
            f"A {label} tem de ser um número finito; recebido {value!r}."
        )

    return value  # type: ignore[return-value]
