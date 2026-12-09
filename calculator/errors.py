"""Erros previsíveis da calculadora.

Todos os erros definidos aqui são erros esperados (entrada do utilizador) e por
isso trazem uma mensagem segura e clara para ser apresentada na consola. A
aplicação nunca deve terminar por causa deles: informa e regressa ao menu.
"""

from __future__ import annotations


class CalculatorError(Exception):
    """Base para erros esperados, com mensagem pronta a mostrar ao utilizador."""

    default_message = "Ocorreu um erro. Tente novamente."

    def __init__(self, message: str | None = None) -> None:
        self.message = message or self.default_message
        super().__init__(self.message)


class InvalidOptionError(CalculatorError):
    """Escolha de menu que não corresponde a nenhuma opção disponível."""

    default_message = "Opção inválida. Escolha uma opção do menu entre 1 e 5."


class InvalidOperandError(CalculatorError):
    """Operando que não pode ser interpretado como número finito."""

    default_message = "Operando inválido. Introduza um número, por exemplo 3 ou 2.5."


class DivisionByZeroError(CalculatorError):
    """Divisão com divisor zero: operação inválida, mas a aplicação continua."""

    default_message = (
        "Não é possível dividir por zero. Introduza um divisor diferente de 0."
    )
