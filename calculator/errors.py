"""Domain errors for the calculator.

Every error carries a stable, machine-readable ``code`` so that the CLI (or any
future transport) can map it to its own representation without inspecting
messages or exception types it does not own.
"""

from __future__ import annotations

from typing import ClassVar


class CalculatorError(Exception):
    """Base class for every error raised by the calculator."""

    code: ClassVar[str] = "calculator_error"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message

    def __str__(self) -> str:  # pragma: no cover - trivial
        return self.message


class InvalidOperandError(CalculatorError):
    """An operand is missing, not a number, or not finite."""

    code: ClassVar[str] = "invalid_operand"


class UnknownOperationError(CalculatorError):
    """The requested operation does not exist in the catalogue."""

    code: ClassVar[str] = "unknown_operation"


class DivisionByZeroError(CalculatorError):
    """The divisor is zero; the quotient is undefined."""

    code: ClassVar[str] = "division_by_zero"


class NegativeSquareRootError(CalculatorError):
    """The radicand is negative; no real square root exists."""

    code: ClassVar[str] = "negative_square_root"


class ResultNotFiniteError(CalculatorError):
    """The operation overflowed and the result is not a real number."""

    code: ClassVar[str] = "result_not_finite"
