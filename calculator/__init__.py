"""Calculadora de consola: operações aritméticas e interface de terminal."""

from .console import MENU_TEXT, Operation, build_menu, format_number, run
from .operations import (
    DivisionByZeroError,
    add,
    divide,
    multiply,
    subtract,
)

__all__ = [
    "MENU_TEXT",
    "DivisionByZeroError",
    "Operation",
    "add",
    "build_menu",
    "divide",
    "format_number",
    "multiply",
    "run",
    "subtract",
]
