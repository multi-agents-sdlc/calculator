"""Regras de domínio da aplicação: aritmética elementar.

As funções deste módulo não conhecem a CLI nem o logging: são puras e podem ser
reutilizadas por qualquer transporte (consola, API, jobs).
"""

from __future__ import annotations


class CalculationError(ValueError):
    """Erro de domínio para operações aritméticas inválidas."""


def add(left: float, right: float) -> float:
    """Soma dois números."""
    return left + right


def subtract(left: float, right: float) -> float:
    """Subtrai o segundo número ao primeiro."""
    return left - right


def multiply(left: float, right: float) -> float:
    """Multiplica dois números."""
    return left * right


def divide(left: float, right: float) -> float:
    """Divide o primeiro número pelo segundo."""
    if right == 0:
        raise CalculationError("divisão por zero não é permitida")
    return left / right
