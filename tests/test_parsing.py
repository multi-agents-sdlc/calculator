"""Testes da conversão de entrada do utilizador para números."""

from __future__ import annotations

import pytest

from calculator.errors import InvalidNumberError
from calculator.parsing import format_number, parse_number


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("3", 3.0),
        (" 2.5 ", 2.5),
        ("-7", -7.0),
        ("1,5", 1.5),
        ("0", 0.0),
        ("1e3", 1000.0),
    ],
)
def test_parse_number_accepts_valid_operands(raw, expected):
    assert parse_number(raw) == expected


@pytest.mark.parametrize("raw", ["", "   ", "abc", "2x", "1,2,3", "nan", "inf", "-inf", "--3"])
def test_parse_number_rejects_invalid_operands(raw):
    with pytest.raises(InvalidNumberError):
        parse_number(raw)


def test_invalid_number_error_mentions_examples():
    with pytest.raises(InvalidNumberError) as exc_info:
        parse_number("dois")

    message = str(exc_info.value)
    assert "dois" in message
    assert "número" in message


@pytest.mark.parametrize(
    ("value", "expected"),
    [(4.0, "4"), (-4.0, "-4"), (4.5, "4.5"), (0.0, "0"), (1 / 3, "0.3333333333333333")],
)
def test_format_number_removes_integer_noise(value, expected):
    assert format_number(value) == expected
