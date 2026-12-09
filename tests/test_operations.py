"""Testes das regras de cálculo (domínio puro, sem consola)."""

from __future__ import annotations

import pytest

from calculator.errors import DivisionByZeroError
from calculator.operations import (
    EXIT_KEY,
    OPERATIONS,
    add,
    calculate,
    divide,
    find_operation,
    format_number,
    menu_keys,
    multiply,
    subtract,
)


@pytest.mark.parametrize(
    ("left", "right", "expected"),
    [
        (2, 3, 5),
        (-2, 2, 0),
        (0.1, 0.2, pytest.approx(0.3)),
        (2.5, 1.5, 4.0),
    ],
)
def test_add(left, right, expected):
    assert add(left, right) == expected


@pytest.mark.parametrize(
    ("left", "right", "expected"),
    [(3, 10, -7), (10, 3, 7), (2.5, 0.5, 2.0)],
)
def test_subtract(left, right, expected):
    assert subtract(left, right) == expected


@pytest.mark.parametrize(
    ("left", "right", "expected"), [(4, 2.5, 10.0), (-3, 3, -9), (0, 100, 0)]
)
def test_multiply(left, right, expected):
    assert multiply(left, right) == expected


def test_divide_returns_quotient():
    assert divide(9, 2) == 4.5
    assert divide(10, 5) == 2


@pytest.mark.parametrize("divisor", [0, 0.0, -0.0])
def test_divide_by_zero_raises_predictable_error(divisor):
    with pytest.raises(DivisionByZeroError) as excinfo:
        divide(1, divisor)

    message = str(excinfo.value).lower()
    assert "dividir por zero" in message
    assert "divisor diferente de 0" in message


def test_operations_cover_required_menu_choices():
    assert [operation.label for operation in OPERATIONS] == [
        "Adição",
        "Subtração",
        "Multiplicação",
        "Divisão",
    ]
    assert menu_keys() == ("1", "2", "3", "4", EXIT_KEY)


def test_find_operation_maps_keys_and_ignores_unknown():
    assert find_operation("1").label == "Adição"
    assert find_operation(" 4 ").label == "Divisão"
    assert find_operation("9") is None
    assert find_operation("") is None


def test_calculate_applies_operation():
    division = find_operation("4")
    assert division is not None
    assert calculate(division, 8, 2) == 4


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        (7.0, "7"),
        (-7.0, "-7"),
        (2.5, "2.5"),
        (0.1 + 0.2, "0.3"),
        (1 / 3, "0.3333333333"),
    ],
)
def test_format_number_is_readable(value, expected):
    assert format_number(value) == expected
