"""Exceções usadas pela lógica da calculadora.

As exceções são independentes de qualquer transporte (consola, HTTP, ...) para
que a camada que as consome decida como as apresentar ao utilizador.
"""


class CalculatorError(Exception):
    """Erro base da calculadora."""


class ValidationError(CalculatorError):
    """O input recebido não tem o formato esperado."""


class DivisionByZeroError(CalculatorError):
    """Tentativa de divisão por zero."""

    def __init__(self, message: str = "divisão por zero não é permitida") -> None:
        super().__init__(message)
