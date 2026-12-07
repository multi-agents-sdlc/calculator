"""Fronteira de entrada da calculadora.

Tudo o que chega do utilizador é tratado como não confiável: entradas vazias,
texto não numérico ou valores não finitos são convertidos em
:class:`InvalidInputError` com uma mensagem utilizável na interface.
"""

from __future__ import annotations

import math
import re
from typing import Union

Number = Union[int, float]

__all__ = ["InvalidInputError", "Number", "parse_number"]

_INTEGER_PATTERN = re.compile(r"^[+-]?\d+$")


class InvalidInputError(ValueError):
    """Entrada do utilizador vazia ou não numérica.

    Attributes:
        field: identificação do campo que falhou a validação (ex.: ``"número"``).
    """

    def __init__(self, message: str, *, field: str = "número") -> None:
        super().__init__(message)
        self.field = field


def parse_number(value: object, *, field: str = "número") -> Number:
    """Converte uma entrada do utilizador num número utilizável pelo domínio.

    Args:
        value: entrada em bruto (``str``, ``int``, ``float``).
        field: nome do campo, usado na mensagem de erro e na interface.

    Returns:
        ``int`` quando a entrada é um inteiro; ``float`` caso contrário.

    Raises:
        InvalidInputError: se a entrada estiver vazia, não for numérica ou
            não representar um número finito.
    """

    if value is None:
        raise InvalidInputError(f"O {field} não pode estar vazio.", field=field)

    if isinstance(value, bool):
        raise InvalidInputError(f"O {field} tem de ser numérico.", field=field)

    if isinstance(value, int):
        # Inteiros são sempre finitos e exatos: não passam por ``float``.
        return value

    if isinstance(value, float):
        return _ensure_finite(value, field=field)

    if isinstance(value, str):
        text = value.strip()
        if not text:
            raise InvalidInputError(f"O {field} não pode estar vazio.", field=field)
        if _INTEGER_PATTERN.match(text):
            return int(text)
        try:
            parsed = float(text)
        except ValueError:
            raise InvalidInputError(
                f"O {field} tem de ser numérico; recebido {value!r}.", field=field
            ) from None
        return _ensure_finite(parsed, field=field)

    raise InvalidInputError(
        f"O {field} tem de ser numérico; recebido {type(value).__name__}.", field=field
    )


def _ensure_finite(number: float, *, field: str) -> float:
    """Rejeita ``NaN`` e infinitos, que não são resultados utilizáveis."""

    if not math.isfinite(number):
        raise InvalidInputError(
            f"O {field} tem de ser um número finito; recebido {number!r}.", field=field
        )

    return number
