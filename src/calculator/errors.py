"""Erros de domínio da calculadora.

Os erros são expostos como subclasses de ``ValueError`` para que qualquer
transporte (CLI, API, UI) possa distinguir entradas inválidas de falhas
inesperadas sem depender de mensagens de texto.
"""

from __future__ import annotations


class CalculatorError(ValueError):
    """Erro base para todas as falhas de domínio da calculadora."""


class InvalidOperandError(CalculatorError):
    """Operando ausente, vazio ou não numérico."""

    def __init__(self, message: str, *, value: object = None) -> None:
        super().__init__(message)
        self.value = value
