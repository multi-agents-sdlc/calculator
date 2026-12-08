"""A small calculator with the four basic operations plus square root."""

from __future__ import annotations

from calculator.calculator import (
    ALIASES,
    OPERATIONS,
    OperationSpec,
    available_operations,
    evaluate,
    resolve,
)
from calculator.errors import (
    CalculatorError,
    DivisionByZeroError,
    InvalidOperandError,
    NegativeSquareRootError,
    ResultNotFiniteError,
    UnknownOperationError,
)
from calculator.operations import add, divide, multiply, square_root, subtract

__all__ = [
    "ALIASES",
    "CalculatorError",
    "DivisionByZeroError",
    "InvalidOperandError",
    "NegativeSquareRootError",
    "OPERATIONS",
    "OperationSpec",
    "ResultNotFiniteError",
    "UnknownOperationError",
    "add",
    "available_operations",
    "divide",
    "evaluate",
    "multiply",
    "resolve",
    "square_root",
    "subtract",
]

__version__ = "0.1.0"
