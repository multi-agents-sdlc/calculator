"""Calculadora com operações matemáticas básicas."""

from __future__ import annotations

from .errors import CalculatorError, InvalidOperandError
from .operations import Number, add

__all__ = ["CalculatorError", "InvalidOperandError", "Number", "add"]

__version__ = "0.1.0"
