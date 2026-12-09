"""Validação e formatação de entrada/saída da consola."""

import math
from typing import Optional, Union

from .errors import InvalidOperandError, InvalidOptionError
from .operations import OPTION_KEYS

Number = Union[int, float]


def parse_number(raw: Optional[str]) -> Number:
    """Converte texto introduzido pelo utilizador num número.

    Aceita inteiros e decimais (``.`` ou ``,`` como separador decimal).
    Levanta :class:`InvalidOperandError` com uma mensagem clara quando o
    valor não é utilizável, para que o chamador possa pedir nova introdução.
    """
    if raw is None:
        raise InvalidOperandError.empty()

    text = raw.strip()
    if not text:
        raise InvalidOperandError.empty()

    normalized = _normalize_decimal_separator(text)

    try:
        return int(normalized)
    except ValueError:
        pass

    try:
        value = float(normalized)
    except (TypeError, ValueError):
        raise InvalidOperandError(text) from None

    if not math.isfinite(value):
        raise InvalidOperandError.not_finite(text)

    return value


def parse_option(raw: Optional[str]) -> str:
    """Valida a opção de menu escolhida e devolve a chave normalizada."""
    if raw is None:
        raise InvalidOptionError()

    text = raw.strip()
    if text in OPTION_KEYS:
        return text

    raise InvalidOptionError(text)


def format_number(value: Number) -> str:
    """Formata um número para apresentação legível na consola."""
    if isinstance(value, float):
        if not math.isfinite(value):
            return str(value)
        if value.is_integer():
            return str(int(value))
        return "{0:.10g}".format(value)
    return str(value)


def _normalize_decimal_separator(text: str) -> str:
    """Trata ``3,5`` como ``3.5`` sem ambiguidade com separadores de milhares."""
    if "," in text and "." not in text:
        return text.replace(",", ".")
    return text
