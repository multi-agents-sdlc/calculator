"""Transformação de texto introduzido no terminal em expressões.

Nesta fase o módulo fixa apenas o contrato consumido pela CLI: a exceção de
parsing e a estrutura de uma expressão. A implementação do parsing pertence a
uma tarefa seguinte.
"""
from __future__ import annotations

from typing import NamedTuple


class ParseError(ValueError):
    """Entrada que não corresponde a uma expressão aritmética válida."""


class Expression(NamedTuple):
    """Expressão binária: ``left`` operador ``right``."""

    left: float
    operator: str
    right: float


def parse_expression(text: str) -> Expression:
    """Deve transformar ``text`` numa :class:`Expression` (a implementar).

    Quando implementada, deve levantar :class:`ParseError` para entradas
    inválidas (texto vazio, operador desconhecido, operandos em falta).
    """
    raise NotImplementedError("parse_expression ainda não está implementada")
