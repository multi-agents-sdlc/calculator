"""Calculadora aritmética de consola.

Uso:
    python -m calculator
"""

from .errors import (
    CalculatorError,
    DivisionByZeroError,
    InvalidOperandError,
    InvalidOptionError,
)
from .menu import CalculatorConsole, main
from .operations import (
    EXIT_KEY,
    OPERATIONS,
    Operation,
    add,
    divide,
    multiply,
    subtract,
)
from .validation import format_number, parse_number, parse_option

__all__ = [
    "CalculatorConsole",
    "CalculatorError",
    "DivisionByZeroError",
    "EXIT_KEY",
    "InvalidOperandError",
    "InvalidOptionError",
    "OPERATIONS",
    "Operation",
    "add",
    "divide",
    "format_number",
    "main",
    "multiply",
    "parse_number",
    "parse_option",
    "subtract",
]
