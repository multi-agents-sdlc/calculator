"""Operações aritméticas suportadas pela calculadora.

Nesta fase o módulo fixa apenas o contrato (operadores e assinaturas das
funções). As implementações pertencem a uma tarefa seguinte, pelo que as
funções levantam ``NotImplementedError`` enquanto não forem completadas.

Nenhuma destas funções é chamada a partir do ponto de entrada nesta fase, logo
o arranque da aplicação não depende delas.
"""
from __future__ import annotations

from typing import Tuple

#: Operadores binários suportados pela calculadora.
OPERATORS: Tuple[str, ...] = ("+", "-", "*", "/")


def add(left: float, right: float) -> float:
    """Deve devolver a soma de ``left`` e ``right`` (a implementar)."""
    raise NotImplementedError("add ainda não está implementada")


def subtract(left: float, right: float) -> float:
    """Deve devolver a diferença entre ``left`` e ``right`` (a implementar)."""
    raise NotImplementedError("subtract ainda não está implementada")


def multiply(left: float, right: float) -> float:
    """Deve devolver o produto de ``left`` por ``right`` (a implementar)."""
    raise NotImplementedError("multiply ainda não está implementada")


def divide(left: float, right: float) -> float:
    """Deve devolver o quociente de ``left`` por ``right`` (a implementar).

    Quando implementada, deve levantar ``ZeroDivisionError`` se ``right`` for
    zero, para que a CLI apresente uma mensagem de erro explícita.
    """
    raise NotImplementedError("divide ainda não está implementada")
