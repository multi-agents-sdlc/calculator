"""Testes do motor de cálculo e da validação de operandos."""

from __future__ import annotations

import pytest

from calculator import engine
from calculator.engine import CalculationError, DivisionByZeroError
from calculator.validation import InvalidOperandError, parse_operand


def test_arithmetic_operations():
    assert engine.add(2, 3) == 5
    assert engine.subtract(10, 4) == 6
    assert engine.multiply(6, 7) == 42
    assert engine.divide(9, 3) == 3
    assert engine.divide(1, 4) == 0.25


def test_operations_accept_negative_and_float_numbers():
    assert engine.add(-2, -3) == -5
    assert engine.subtract(1.5, 0.5) == 1.0
    assert engine.multiply(-2.5, 2) == -5.0


def test_divide_round_trip_is_deterministic():
    for first, second in ((1, 3), (7, 2), (-9, 4), (0, 5)):
        result = engine.divide(first, second)
        assert pytest.approx(result * second, rel=1e-12, abs=1e-12) == first


@pytest.mark.parametrize("divisor", [0, 0.0, -0.0])
def test_divide_by_zero_raises_domain_error(divisor):
    with pytest.raises(DivisionByZeroError) as error:
        engine.divide(1, divisor)

    assert isinstance(error.value, CalculationError)
    assert "zero" in str(error.value)


def test_division_by_zero_message_is_user_facing():
    with pytest.raises(DivisionByZeroError) as error:
        engine.divide(8, 0)

    assert str(error.value) == "Não é possível dividir por zero."


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("2", 2.0),
        (" 3 ", 3.0),
        ("-4", -4.0),
        ("+5", 5.0),
        ("2.5", 2.5),
        ("1,5", 1.5),
        ("0", 0.0),
        ("1e3", 1000.0),
        (7, 7.0),
        (2.5, 2.5),
    ],
)
def test_parse_operand_accepts_valid_numbers(raw, expected):
    assert parse_operand(raw) == expected


@pytest.mark.parametrize(
    "raw",
    ["", "   ", "abc", "2x", "1.2.3", "nan", "inf", "-infinity", "1,2,3", None, "--2"],
)
def test_parse_operand_rejects_invalid_input(raw):
    with pytest.raises(InvalidOperandError):
        parse_operand(raw)


def test_invalid_operand_error_message_includes_rejected_value():
    with pytest.raises(InvalidOperandError) as error:
        parse_operand("abc")

    assert "abc" in str(error.value)
    assert error.value.raw == "abc"
