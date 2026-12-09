"""Calculadora de consola: operações aritméticas com menu interativo."""

from __future__ import annotations

from .cli import ConsoleCalculator, main, render_menu
from .errors import CalculatorError, DivisionByZeroError, InvalidNumberError
from .operations import EXIT_KEY, OPERATIONS, Operation, add, divide, get_operation, multiply, subtract
from .parsing import format_number, parse_number

__all__ = [
    "CalculatorError",
    "ConsoleCalculator",
    "DivisionByZeroError",
    "EXIT_KEY",
    "InvalidNumberError",
    "OPERATIONS",
    "Operation",
    "add",
    "divide",
    "format_number",
    "get_operation",
    "main",
    "multiply",
    "parse_number",
    "render_menu",
    "subtract",
]
