"""Testes de validação dos operandos introduzidos pelo utilizador."""

from __future__ import annotations

import pytest

from calculator.errors import InvalidOperandError
from calculator.validation import parse_operand


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("2", 2.0),
        (" 3.5 ", 3.5),
        ("-4", -4.0),
        ("+8", 8.0),
        ("2,5", 2.5),
        ("0", 0.0),
        ("1e3", 1000.0),
    ],
)
def test_parse_operand_accepts_valid_numbers(raw, expected):
    assert parse_operand(raw) == expected


@pytest.mark.parametrize("raw", ["", "   ", None, "abc", "1.2.3", "2 3", "3/4", "nan", "inf", "-inf"])
def test_parse_operand_rejects_invalid_input(raw):
    with pytest.raises(InvalidOperandError) as excinfo:
        parse_operand(raw)

    message = str(excinfo.value)
    assert "Operando inválido" in message
    assert "exemplo" in message


def test_parse_operand_message_quotes_the_offending_value():
    with pytest.raises(InvalidOperandError) as excinfo:
        parse_operand("abc")
    assert '"abc"' in str(excinfo.value)


def test_parse_operand_empty_message_explains_correction():
    with pytest.raises(InvalidOperandError) as excinfo:
        parse_operand("   ")
    assert "vazio" in str(excinfo.value)
    assert "Introduza um número" in str(excinfo.value)
