"""Conversão entre texto do terminal e números do domínio."""

from __future__ import annotations

import math

from .errors import InvalidNumberError

# Acima deste limite a conversão float -> int deixa de ser legível/segura.
_SAFE_INTEGER_LIMIT = 1e16


def parse_number(raw: str) -> float:
    """Converte ``raw`` num ``float`` finito.

    Aceita inteiros, decimais com ponto ou vírgula, sinal negativo e espaços
    em torno do valor. Qualquer outra entrada (texto, vazio, ``nan``, ``inf``)
    resulta em :class:`InvalidNumberError`, para que a consola informe o
    utilizador em vez de rebentar.
    """
    if not isinstance(raw, str):
        raise InvalidNumberError(str(raw))

    cleaned = raw.strip().replace(",", ".")
    if not cleaned:
        raise InvalidNumberError(raw)

    try:
        value = float(cleaned)
    except (TypeError, ValueError) as exc:
        raise InvalidNumberError(raw) from exc

    if not math.isfinite(value):
        raise InvalidNumberError(raw)

    return value


def format_number(value: float) -> str:
    """Formata um número para apresentação, sem ruído de ``.0``.

    >>> format_number(4.0)
    '4'
    >>> format_number(4.5)
    '4.5'
    """
    if math.isfinite(value) and value.is_integer() and abs(value) < _SAFE_INTEGER_LIMIT:
        return str(int(value))
    return f"{value}"
