"""Validação e normalização de entrada introduzida pelo utilizador."""

from __future__ import annotations

import math


class InvalidNumberError(ValueError):
    """A entrada recebida não representa um número utilizável."""

    def __init__(self, raw: str) -> None:
        self.raw = raw
        display = (raw or "").strip()
        if display:
            message = (
                f"Entrada inválida: '{display}' não é um número. "
                "Introduza um número válido."
            )
        else:
            message = "Entrada inválida: introduza um número válido."
        super().__init__(message)


def parse_number(raw: str) -> float:
    """Converte a entrada textual num número finito.

    Aceita o separador decimal português (``,``) e tolera espaços em branco.
    Levanta :class:`InvalidNumberError` com uma mensagem pronta a apresentar
    quando a entrada é vazia, ambígua ou não numérica.
    """
    text = (raw or "").strip()
    if not text:
        raise InvalidNumberError(raw or "")
    if "," in text and "." in text:
        # "1.234,56" e "1,234.56" são ambíguos: não adivinhamos a intenção.
        raise InvalidNumberError(text)

    normalized = text.replace(",", ".")
    try:
        value = float(normalized)
    except ValueError as error:
        raise InvalidNumberError(text) from error

    if not math.isfinite(value):
        raise InvalidNumberError(text)
    return value


__all__ = ["InvalidNumberError", "parse_number"]
