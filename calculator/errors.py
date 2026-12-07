"""Domain errors raised by the calculator."""

from __future__ import annotations


class CalculatorError(ValueError):
    """Base error for problems the user can fix by changing the input."""

    message = "Invalid calculator input."

    def __init__(self, message: str | None = None) -> None:
        super().__init__(message or self.message)


class InvalidNumberError(CalculatorError):
    """Raised when a value cannot be interpreted as a finite number."""

    message = "The value must be a number."

    def __init__(self, value: object, field: str = "value") -> None:
        self.value = value
        self.field = field
        super().__init__(
            f"Invalid number for '{field}': {value!r}. "
            "Provide an integer or a floating point number."
        )
