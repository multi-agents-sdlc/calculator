"""Validação e normalização do input textual do utilizador."""

from __future__ import annotations

import math
from typing import Iterable

from .errors import ValidationError


def parse_number(raw: str) -> float:
    """Converte o texto introduzido pelo utilizador num ``float``.

    Aceita vírgula como separador decimal (hábito em português) e espaços em
    volta. Levanta ``ValidationError`` para texto vazio, não numérico ou não
    finito, com uma mensagem pensada para ser mostrada ao utilizador.
    """
    text = (raw or "").strip()
    if not text:
        raise ValidationError("introduza um número (ex.: 2 ou 3.5).")

    normalised = text.replace(",", ".")
    try:
        value = float(normalised)
    except ValueError as error:
        raise ValidationError(
            f'"{text}" não é um número válido; introduza um valor numérico (ex.: 2 ou 3.5).'
        ) from error

    if not math.isfinite(value):
        raise ValidationError(f'"{text}" não é um número finito suportado.')

    return value


def parse_menu_option(raw: str, allowed: Iterable[str]) -> str:
    """Valida a opção de menu escolhida.

    Devolve a opção já normalizada (sem espaços) quando pertence a ``allowed``;
    caso contrário levanta ``ValidationError`` indicando as opções suportadas.
    """
    allowed_options = {str(option) for option in allowed}
    text = (raw or "").strip()
    if text in allowed_options:
        return text

    options_text = ", ".join(sorted(allowed_options))
    raise ValidationError(
        f'opção inválida "{text}"; escolha uma das opções do menu ({options_text}).'
    )
