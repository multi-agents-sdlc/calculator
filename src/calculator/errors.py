"""Erros de domínio da calculadora.

Os erros vivem num módulo próprio para que qualquer camada (CLI, API,
testes) possa reagir a falhas sem depender da implementação das operações.
"""

from __future__ import annotations

__all__ = ["CalculatorError", "InvalidOperandError"]


class CalculatorError(Exception):
    """Erro base de todas as falhas de domínio da calculadora."""


class InvalidOperandError(CalculatorError, TypeError):
    """Um operando recebido não é um número válido.

    Herda também de ``TypeError`` para que chamadores que programam contra
    tipos Python (e não contra o domínio) continuem a ter um erro idiomático.
    """

    def __init__(self, operand_name: str, value: object) -> None:
        self.operand_name = operand_name
        self.value = value
        super().__init__(
            f"Operando '{operand_name}' deve ser um número (int ou float), "
            f"recebido {type(value).__name__}: {value!r}"
        )
