"""Operações matemáticas puras da calculadora.

As funções deste módulo não conhecem transporte nem persistência: recebem
números já validados e devolvem o resultado, ou levantam um
:class:`~calculator.errors.CalculationError` quando a operação é impossível.
"""

from __future__ import annotations

from numbers import Real

from calculator.errors import DivisionByZeroError, InvalidNumberError

__all__ = ["divide"]


def _require_real(value: object, label: str) -> None:
    """Garante que ``value`` é um número real e não booleano."""
    if isinstance(value, bool) or not isinstance(value, Real):
        raise InvalidNumberError(
            f"Erro: o {label} deve ser um número, recebido {value!r}."
        )


def divide(dividend: Real, divisor: Real) -> float:
    """Divide ``dividend`` por ``divisor`` e devolve o quociente.

    Args:
        dividend: Número a dividir (numerador). Aceita inteiros e flutuantes.
        divisor: Número pelo qual se divide (denominador).

    Returns:
        O quociente da divisão como ``float``.

    Raises:
        InvalidNumberError: Se algum dos operandos não for numérico.
        DivisionByZeroError: Se ``divisor`` for zero.
    """
    _require_real(dividend, "dividendo")
    _require_real(divisor, "divisor")

    if divisor == 0:
        raise DivisionByZeroError(
            "Erro: não é possível dividir por zero."
        )

    return dividend / divisor
