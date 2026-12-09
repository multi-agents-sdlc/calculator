"""Erros de domínio da calculadora.

Cada erro carrega uma mensagem pronta a apresentar ao utilizador, sem
detalhes internos (stack traces, tipos de exceção, valores sensíveis).
"""

from __future__ import annotations

from typing import Optional


class CalculatorError(Exception):
    """Erro base da calculadora.

    A ``str()`` da exceção é sempre uma mensagem compreensível para o
    utilizador final, pronta a ser escrita na consola.
    """


class InvalidOperandError(CalculatorError):
    """O texto introduzido não representa um operando numérico válido."""

    def __init__(self, raw: Optional[str] = None) -> None:
        self.raw = "" if raw is None else raw
        if self.raw.strip():
            message = (
                f"Entrada inválida: '{self.raw.strip()}' não é um número. "
                "Introduza um valor numérico, por exemplo 12 ou 3.5."
            )
        else:
            message = (
                "Entrada inválida: o operando não pode estar vazio. "
                "Introduza um valor numérico, por exemplo 12 ou 3.5."
            )
        super().__init__(message)


class InvalidOperatorError(CalculatorError):
    """A opção escolhida não corresponde a nenhuma operação suportada."""

    def __init__(self, raw: Optional[str] = None) -> None:
        self.raw = "" if raw is None else raw
        if self.raw.strip():
            message = (
                f"Opção inválida: '{self.raw.strip()}'. "
                "Escolha 1 (adição), 2 (subtração), 3 (multiplicação), "
                "4 (divisão) ou 5 (sair)."
            )
        else:
            message = (
                "Opção inválida: a opção não pode estar vazia. "
                "Escolha 1 (adição), 2 (subtração), 3 (multiplicação), "
                "4 (divisão) ou 5 (sair)."
            )
        super().__init__(message)


class DivisionByZeroError(CalculatorError):
    """Tentativa de divisão por zero: não produz resultado."""

    def __init__(self) -> None:
        super().__init__(
            "Não é possível dividir por zero. "
            "Introduza um divisor diferente de zero."
        )
