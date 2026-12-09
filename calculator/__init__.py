"""Calculadora de consola: operações aritméticas com tratamento de erros."""

from __future__ import annotations

from .errors import (
    CalculatorError,
    DivisionByZeroError,
    InvalidOperandError,
    InvalidOptionError,
)
from .operations import (
    EXIT_KEY,
    OPERATIONS,
    Operation,
    add,
    calculate,
    divide,
    find_operation,
    format_number,
    multiply,
    subtract,
)
from .validation import parse_operand

__all__ = [
    "CalculatorError",
    "DivisionByZeroError",
    "EXIT_KEY",
    "InvalidOperandError",
    "InvalidOptionError",
    "OPERATIONS",
    "Operation",
    "add",
    "calculate",
    "divide",
    "find_operation",
    "format_number",
    "multiply",
    "parse_operand",
    "subtract",
]
