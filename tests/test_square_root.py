"""Testes da operação de raiz quadrada.

Cobrem o critério de aceitação da task:
- Dado um número positivo, a função devolve a raiz quadrada dele.
E os critérios da calculadora:
- Aceita inteiros e flutuantes.
- Entradas vazias ou não numéricas devolvem mensagem de erro.
"""

from __future__ import annotations

import math

import pytest

from calculator import DomainError, InvalidInputError, square_root
from calculator.errors import CalculatorError


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        (9, 3.0),
        (4, 2.0),
        (0, 0.0),
        (1, 1.0),
        (2.25, 1.5),
        (0.25, 0.5),
        (1e6, 1000.0),
        (144, 12.0),
    ],
)
def test_square_root_of_positive_numbers(value, expected):
    assert square_root(value) == pytest.approx(expected)


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("9", 3.0),
        (" 16 ", 4.0),
        ("2.25", 1.5),
        ("0.25", 0.5),
        ("1e2", 10.0),
    ],
)
def test_square_root_accepts_numeric_text(text, expected):
    assert square_root(text) == pytest.approx(expected)


def test_square_root_keeps_float_precision():
    root = square_root(2.0)

    assert isinstance(root, float)
    assert root == pytest.approx(math.sqrt(2.0))
    assert root == pytest.approx(1.4142135623730951)


def test_square_root_of_large_positive_number():
    assert square_root(1e12) == pytest.approx(1e6)


def test_square_root_of_negative_number_raises_domain_error():
    with pytest.raises(DomainError) as exc_info:
        square_root(-4)

    assert "negativo" in str(exc_info.value)


@pytest.mark.parametrize("value", [None, "", "   "])
def test_square_root_rejects_empty_input(value):
    with pytest.raises(InvalidInputError) as exc_info:
        square_root(value)

    assert "Entrada vazia" in str(exc_info.value)


@pytest.mark.parametrize("value", ["abc", "3,5", "x1", True, False, [], {}])
def test_square_root_rejects_non_numeric_input(value):
    with pytest.raises(InvalidInputError):
        square_root(value)


@pytest.mark.parametrize("value", ["nan", "inf", "-inf", math.nan, math.inf])
def test_square_root_rejects_non_finite_input(value):
    with pytest.raises(InvalidInputError):
        square_root(value)


def test_errors_are_calculator_errors():
    # Contrato estável: todos os erros da calculadora partilham a base comum.
    assert issubclass(InvalidInputError, CalculatorError)
    assert issubclass(DomainError, CalculatorError)
    assert issubclass(InvalidInputError, ValueError)
