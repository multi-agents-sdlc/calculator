"""Operações aritméticas suportadas pela calculadora.

As assinaturas ficam definidas nesta tarefa para fixar o contrato usado pelo
parser e pela CLI; a implementação pertence à tarefa de operações.

Regras de domínio conhecidas:

- a divisão por zero deve ser sinalizada com ``ZeroDivisionError`` e traduzida
  pela CLI numa mensagem legível (ex.: ``Erro: divisão por zero``).
"""

from __future__ import annotations

OPERATORS = ("+", "-", "*", "/")


def add(left: float, right: float) -> float:
    """Devolve ``left + right``."""
    raise NotImplementedError("add será implementada na tarefa de operações.")


def subtract(left: float, right: float) -> float:
    """Devolve ``left - right``."""
    raise NotImplementedError("subtract será implementada na tarefa de operações.")


def multiply(left: float, right: float) -> float:
    """Devolve ``left * right``."""
    raise NotImplementedError("multiply será implementada na tarefa de operações.")


def divide(left: float, right: float) -> float:
    """Devolve ``left / right``.

    Levanta ``ZeroDivisionError`` quando ``right`` é zero.
    """
    raise NotImplementedError("divide será implementada na tarefa de operações.")
