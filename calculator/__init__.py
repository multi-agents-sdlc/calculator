"""Calculadora simples com operações matemáticas básicas."""

from __future__ import annotations

from .errors import CalculatorError, DomainError, InvalidInputError
from .operations import square_root
from .validation import parse_number

__all__ = [
    "CalculatorError",
    "DomainError",
    "InvalidInputError",
    "parse_number",
    "square_root",
]
