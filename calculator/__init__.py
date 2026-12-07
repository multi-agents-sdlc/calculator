"""Calculadora com operações matemáticas básicas."""

from calculator.calculator import DIVISION_OPERATIONS, calculate, parse_number
from calculator.errors import (
    CalculationError,
    DivisionByZeroError,
    InvalidNumberError,
    UnsupportedOperationError,
)
from calculator.operations import divide

__all__ = [
    "DIVISION_OPERATIONS",
    "CalculationError",
    "DivisionByZeroError",
    "InvalidNumberError",
    "UnsupportedOperationError",
    "calculate",
    "divide",
    "parse_number",
]
