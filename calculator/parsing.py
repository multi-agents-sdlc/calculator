"""Normalização e validação de números recebidos do exterior.

Todo o input externo é tratado como não confiável: strings vazias,
espaços, ``None``, booleanos, ``NaN`` e infinitos são rejeitados com
``InvalidInputError`` para que as operações trabalhem apenas com
números reais finitos.
"""

from __future__ import annotations

import math
from typing import Union

from .errors import InvalidInputError

Number = Union[int, float]

__all__ = ["Number", "to_number", "to_numbers"]


def to_number(value: object, *, field: str = "número") -> Number:
    """Converte ``value`` num ``int`` ou ``float`` finito.

    Aceita números já tipados (int/float) e representações textuais
    com sinal, casas decimais e expoente (ex.: ``"-4.5"``, ``"1e3"``).
    """
    number = _coerce(value, field)
    if isinstance(number, float) and not math.isfinite(number):
        raise InvalidInputError(
            f"O {field} deve ser um número finito."
        )
    return number


def to_numbers(*values: object, fields: tuple[str, ...] | None = None) -> tuple[Number, ...]:
    """Converte vários valores, propagando o nome do campo em erro."""
    names = fields or tuple(f"número {index + 1}" for index in range(len(values)))
    return tuple(to_number(value, field=name) for value, name in zip(values, names))


def _coerce(value: object, field: str) -> Number:
    # ``bool`` é subclasse de ``int``, mas não representa um número do domínio.
    if isinstance(value, bool):
        raise InvalidInputError(f"O {field} deve ser um número válido.")

    if isinstance(value, (int, float)):
        return value

    if isinstance(value, str):
        text = value.strip()
        if not text:
            raise InvalidInputError(f"O {field} não pode estar vazio.")
        try:
            return int(text)
        except ValueError:
            pass
        try:
            return float(text)
        except ValueError:
            raise InvalidInputError(
                f"O {field} deve ser um número válido: recebido {value!r}."
            ) from None

    raise InvalidInputError(f"O {field} deve ser um número válido.")
