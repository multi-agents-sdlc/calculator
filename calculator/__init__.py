"""Calculadora com operações matemáticas básicas."""

from __future__ import annotations

from .errors import CalculatorError, DomainError
from .operations import square_root, to_number

__all__ = [
    "CalculatorError",
    "DomainError",
    "square_root",
    "to_number",
]
