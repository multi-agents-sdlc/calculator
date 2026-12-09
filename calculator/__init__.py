"""Calculadora de consola.

Camadas:

* :mod:`calculator.operations` — domínio: operações suportadas e cálculo puro.
* :mod:`calculator.validation` — validação da entrada do utilizador.
* :mod:`calculator.cli` — menu de consola que liga validação e domínio.

A aplicação não usa base de dados, rede nem autenticação: funciona apenas com a
entrada e a saída padrão da consola.
"""

from .errors import (
    CalculatorError,
    DivisionByZeroError,
    InvalidOperandError,
    InvalidOperationError,
)
from .operations import Operation, apply, format_number
from .validation import EXIT_CHOICE, is_exit, parse_operand, validate_operation

__all__ = [
    "CalculatorError",
    "DivisionByZeroError",
    "EXIT_CHOICE",
    "InvalidOperandError",
    "InvalidOperationError",
    "Operation",
    "apply",
    "format_number",
    "is_exit",
    "parse_operand",
    "validate_operation",
]
