"""Erros de domínio da calculadora.

As mensagens são constantes para que possam ser reutilizadas pela CLI e
verificadas em testes sem acoplar a mensagem ao código de chamada.
"""

from __future__ import annotations

INVALID_INPUT_MESSAGE = "Erro: entrada inválida. Introduza dois números."
DIVISION_BY_ZERO_MESSAGE = "Erro: não é possível dividir por zero."


class CalculatorError(Exception):
    """Erro base para falhas de cálculo.

    Expõe sempre ``message`` para que as camadas de apresentação possam
    mostrar um texto seguro ao utilizador sem inspecionar o tipo concreto.
    """

    message: str = "Erro: não foi possível realizar o cálculo."

    def __init__(self, message: str | None = None) -> None:
        if message is not None:
            self.message = message
        super().__init__(self.message)


class InvalidInputError(CalculatorError):
    """Entrada vazia, ausente ou não numérica."""

    message = INVALID_INPUT_MESSAGE


class DivisionByZeroError(CalculatorError):
    """O divisor de uma divisão é zero."""

    message = DIVISION_BY_ZERO_MESSAGE
