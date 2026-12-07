"""Calculadora simples para operações matemáticas básicas."""

from calculator.operations import add
from calculator.validation import InvalidInputError, Number, parse_number

__all__ = ["InvalidInputError", "Number", "add", "parse_number"]
__version__ = "0.1.0"
