"""Testes das operações aritméticas e do registo do menu."""

from __future__ import annotations

import pytest

from calculator.errors import DivisionByZeroError
from calculator.operations import (
    EXIT_KEY,
    OPERATIONS,
    add,
    divide,
    get_operation,
    is_exit_option,
    multiply,
    subtract,
)


@pytest.mark.parametrize(
    ("operation", "left", "right", "expected"),
    [
        (add, 2, 3, 5),
        (add, -2, -3, -5),
        (subtract, 9, 4, 5),
        (subtract, 4, 9, -5),
        (multiply, 6, 7, 42),
        (multiply, 1.5, 2, 3),
        (divide, 8, 2, 4),
        (divide, 1, 4, 0.25),
    ],
)
def test_arithmetic_operations_return_expected_result(operation, left, right, expected):
    assert operation(left, right) == expected


def test_divide_by_zero_raises_domain_error():
    with pytest.raises(DivisionByZeroError):
        divide(1, 0)


def test_divide_by_negative_zero_raises_domain_error():
    with pytest.raises(DivisionByZeroError):
        divide(-5, -0.0)


def test_domain_error_message_is_human_readable():
    with pytest.raises(DivisionByZeroError) as exc_info:
        divide(10, 0)

    assert "zero" in str(exc_info.value).lower()


def test_menu_exposes_all_required_operations_and_exit():
    keys = [operation.key for operation in OPERATIONS]

    assert keys == ["1", "2", "3", "4"]
    assert [operation.label for operation in OPERATIONS] == [
        "Adição",
        "Subtração",
        "Multiplicação",
        "Divisão",
    ]
    assert is_exit_option(EXIT_KEY)


@pytest.mark.parametrize(
    ("key", "expected_label"),
    [("1", "Adição"), ("2", "Subtração"), ("3", "Multiplicação"), ("4", "Divisão")],
)
def test_get_operation_accepts_known_keys_with_surrounding_spaces(key, expected_label):
    operation = get_operation(f"  {key} ")

    assert operation is not None
    assert operation.label == expected_label


@pytest.mark.parametrize("key", ["0", "5", "9", "", "add", "1.0"])
def test_get_operation_returns_none_for_unknown_keys(key):
    assert get_operation(key) is None
