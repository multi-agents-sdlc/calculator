"""Calculadora de consola: motor de cálculo + interface de menu."""

from __future__ import annotations

from .engine import (
    CalculationError,
    DivisionByZeroError,
    InvalidOperandError,
    Operation,
    UnknownOperationError,
    add,
    calculate,
    divide,
    format_result,
    multiply,
    parse_operand,
    subtract,
)

__all__ = [
    "CalculationError",
    "DivisionByZeroError",
    "InvalidOperandError",
    "Operation",
    "UnknownOperationError",
    "add",
    "subtract",
    "multiply",
    "divide",
    "calculate",
    "parse_operand",
    "format_result",
]

__version__ = "1.0.0"
