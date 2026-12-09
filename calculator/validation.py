"""Validação e normalização de entradas escritas pelo utilizador."""

from __future__ import annotations

import math

from .errors import InvalidOperandError

_NUMBER_HINT = "Introduza um número, por exemplo 3 ou 2.5."


def parse_operand(raw: str | None) -> float:
    """Converte a entrada do utilizador num número finito.

    Aceita espaços em redor e a vírgula como separador decimal (ex.: ``2,5``),
    porque é o formato habitual em português. Entradas vazias, textuais ou não
    finitas (``inf``/``nan``) são rejeitadas com uma mensagem clara.
    """
    text = (raw or "").strip()
    if not text:
        raise InvalidOperandError(f"Operando inválido: valor vazio. {_NUMBER_HINT}")

    candidate = text
    if "," in candidate and "." not in candidate:
        candidate = candidate.replace(",", ".")

    try:
        value = float(candidate)
    except (TypeError, ValueError):
        raise InvalidOperandError(
            f'Operando inválido: "{text}". {_NUMBER_HINT}'
        ) from None

    if not math.isfinite(value):
        raise InvalidOperandError(
            f'Operando inválido: "{text}". Introduza um número finito, por exemplo 3 ou 2.5.'
        )

    return value
