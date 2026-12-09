"""Validação da entrada de texto do utilizador para a calculadora.

A conversão de texto em número é isolada do menu para que o ciclo de
execução apenas decida o que apresentar quando a entrada é inválida.
"""

from __future__ import annotations

import math

#: Separador decimal alternativo aceite (pt-PT / pt-BR).
DECIMAL_COMMA = ","


class InvalidOperandError(ValueError):
    """O texto introduzido não representa um número válido."""

    def __init__(self, raw: object, message: str | None = None) -> None:
        self.raw = "" if raw is None else str(raw)
        super().__init__(
            message or f"'{self.raw.strip()}' não é um número válido."
        )


def parse_operand(raw: object) -> float:
    """Converte a entrada do utilizador num `float` finito.

    Aceita inteiros, decimais, sinais e vírgula como separador decimal.
    Rejeita texto vazio, texto não numérico e valores não finitos
    (`nan`, `inf`) com `InvalidOperandError`.
    """
    text = "" if raw is None else str(raw).strip()
    if not text:
        raise InvalidOperandError(raw)

    # Aceita "1,5" quando não existe ponto decimal na mesma entrada.
    if DECIMAL_COMMA in text and "." not in text:
        text = text.replace(DECIMAL_COMMA, ".")

    try:
        value = float(text)
    except (TypeError, ValueError):
        raise InvalidOperandError(raw) from None

    if not math.isfinite(value):
        raise InvalidOperandError(raw)

    return value
