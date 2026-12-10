"""Calculadora de consola com as quatro operações aritméticas básicas."""

from __future__ import annotations

from .operacoes import (
    OPERACOES,
    OPERADORES_SUPORTADOS,
    dividir,
    formatar_resultado,
    multiplicar,
    obter_operacao,
    somar,
    subtrair,
)

__all__ = [
    "OPERACOES",
    "OPERADORES_SUPORTADOS",
    "dividir",
    "formatar_resultado",
    "multiplicar",
    "obter_operacao",
    "somar",
    "subtrair",
]
