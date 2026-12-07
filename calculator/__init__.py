"""Calculadora com operações matemáticas básicas.

Ponto de entrada público do pacote: as camadas de transporte (CLI, API)
consomem apenas estes símbolos.
"""

from .errors import CalculatorError, InvalidInputError, MathDomainError
from .operations import sqrt
from .parsing import Number, to_number, to_numbers

__all__ = [
    "CalculatorError",
    "InvalidInputError",
    "MathDomainError",
    "Number",
    "sqrt",
    "to_number",
    "to_numbers",
]
