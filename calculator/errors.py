"""Erros de domínio da calculadora.

Mantém os erros independentes de qualquer transporte (CLI, HTTP, UI) para que
as regras de negócio possam ser reutilizadas e testadas isoladamente.
"""

from __future__ import annotations


class CalculatorError(Exception):
    """Erro base da calculadora, com mensagem segura para o utilizador."""


class InvalidInputError(CalculatorError, ValueError):
    """Entrada ausente, vazia ou não numérica.

    Herda de ``ValueError`` para que chamadores Python habituais possam capturar
    o erro sem conhecer a hierarquia interna da calculadora.
    """


class DomainError(CalculatorError):
    """Operação matematicamente indefinida (ex.: raiz quadrada de negativo)."""
