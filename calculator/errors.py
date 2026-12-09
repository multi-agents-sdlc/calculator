"""Erros de domínio partilhados pela calculadora.

Estes erros são a fronteira entre as regras de negócio e a camada de
apresentação (consola): o domínio descreve *o que* falhou e o CLI decide
*como* comunicar ao utilizador, mantendo a aplicação viva.
"""

from __future__ import annotations


class CalculatorError(Exception):
    """Erro base para falhas esperadas da calculadora."""


class InvalidNumberError(CalculatorError):
    """O operando introduzido pelo utilizador não é um número válido."""

    def __init__(self, value: str) -> None:
        self.value = value
        super().__init__(
            f"Valor inválido: {value!r}. Introduz um número, por exemplo 3, -2.5 ou 1,5."
        )


class DivisionByZeroError(CalculatorError):
    """Divisão com divisor zero; deve ser reportada sem terminar a aplicação."""

    def __init__(
        self, message: str = "Não é possível dividir por zero. Introduz um divisor diferente de 0."
    ) -> None:
        super().__init__(message)
