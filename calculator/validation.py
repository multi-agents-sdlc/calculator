"""Parsing and validation helpers shared by every calculator operation.

User input always arrives as text (a CLI prompt, an HTTP body, ...) so the
operations accept either real numbers or numeric strings and normalise them
here, in a single place, before any arithmetic happens.
"""

from __future__ import annotations

import math
from typing import Union

from calculator.errors import InvalidNumberError

Number = Union[int, float]


def to_number(value: object, field: str = "value") -> Number:
    """Return ``value`` as an ``int`` or ``float``.

    Booleans, ``None``, empty strings, non numeric strings and non finite
    floats are rejected with :class:`InvalidNumberError` so callers can show a
    friendly message instead of leaking a ``ValueError``/``TypeError``.
    """
    if isinstance(value, bool):
        raise InvalidNumberError(value, field)

    if isinstance(value, (int, float)):
        return _ensure_finite(value, field)

    if isinstance(value, str):
        return _parse_string(value, field)

    raise InvalidNumberError(value, field)


def _parse_string(value: str, field: str) -> Number:
    text = value.strip()
    if not text:
        raise InvalidNumberError(value, field)

    # ``float`` accepts "1e3", "inf" and "nan": normalise through it, then keep
    # the exact integer type when the caller typed an integer literal.
    try:
        parsed = float(text)
    except ValueError as exc:
        raise InvalidNumberError(value, field) from exc

    parsed = _ensure_finite(parsed, field)
    return int(parsed) if _is_integer_literal(text, parsed) else parsed


def _is_integer_literal(text: str, parsed: float) -> bool:
    """Tell whether ``text`` represents an integer without a decimal part."""
    if not parsed.is_integer():
        return False
    return not any(marker in text.lower() for marker in (".", "e"))


def _ensure_finite(value: Number, field: str) -> Number:
    if isinstance(value, float) and not math.isfinite(value):
        raise InvalidNumberError(value, field)
    return value
