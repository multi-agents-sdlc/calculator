"""Erros esperados da aplicação de consola.

Todos herdam de :class:`CalculatorError`, para que a camada de consola possa
distinguir falhas previstas (entrada inválida, divisor zero) de erros
inesperados do programa: as primeiras produzem uma mensagem clara e o regresso
ao menu, as segundas não devem ser silenciadas.
"""

from __future__ import annotations


class CalculatorError(Exception):
    """Base para erros previstos e comunicáveis ao utilizador."""


class InvalidOperandError(CalculatorError):
    """O valor introduzido para um operando não é um número válido."""


class InvalidOperationError(CalculatorError):
    """A opção escolhida não corresponde a nenhuma operação suportada."""


class DivisionByZeroError(CalculatorError):
    """O divisor é zero, pelo que a divisão não tem resultado definido."""
