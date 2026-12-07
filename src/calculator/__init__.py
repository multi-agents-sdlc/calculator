"""Calculadora com operações matemáticas básicas."""

from __future__ import annotations

from .errors import CalculatorError, InvalidOperandError
from .numbers import Number, to_number
from .operations import add

__all__ = [
    "CalculatorError",
    "InvalidOperandError",
    "Number",
    "add",
    "to_number",
]
