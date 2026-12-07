"""Erros de domínio da calculadora.

Mantêm mensagens estáveis e seguras, independentes do transporte
(CLI, API, testes) que estiver a consumir as operações.
"""


class CalculatorError(Exception):
    """Erro base para todas as falhas da calculadora."""


class InvalidInputError(CalculatorError, ValueError):
    """Entrada vazia, ausente ou não numérica."""


class MathDomainError(CalculatorError, ValueError):
    """Operação matematicamente indefinida para os números recebidos."""
