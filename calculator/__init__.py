"""Calculadora com operações matemáticas básicas."""

from __future__ import annotations

from calculator.errors import CalculatorError, InvalidNumberError
from calculator.operations import multiply
from calculator.validation import Number, to_number

__all__ = [
    "CalculatorError",
    "InvalidNumberError",
    "Number",
    "multiply",
    "to_number",
]
