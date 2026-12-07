"""Calculadora com operações matemáticas básicas."""

from __future__ import annotations

from .errors import (
    DIVISION_BY_ZERO_MESSAGE,
    INVALID_INPUT_MESSAGE,
    CalculatorError,
    DivisionByZeroError,
    InvalidInputError,
)
from .operations import divide, safe_divide, to_number

__all__ = [
    "DIVISION_BY_ZERO_MESSAGE",
    "INVALID_INPUT_MESSAGE",
    "CalculatorError",
    "DivisionByZeroError",
    "InvalidInputError",
    "divide",
    "safe_divide",
    "to_number",
]
