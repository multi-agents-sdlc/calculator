"""Erros de domínio da calculadora.

Os erros herdam de :class:`ValueError` para que possam ser apanhados por código
que já trate entradas inválidas como ``ValueError``, sem obrigar a conhecer a
hierarquia interna da calculadora.
"""

from __future__ import annotations


class CalculatorError(ValueError):
    """Entrada inválida para uma operação da calculadora."""


class DomainError(CalculatorError):
    """Entrada bem formada mas que viola uma regra matemática da operação."""
