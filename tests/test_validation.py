"""Testes da fronteira de entrada: entradas vazias e não numéricas."""

from __future__ import annotations

import pytest

from calculator.operations import add
from calculator.validation import InvalidInputError, parse_number


@pytest.mark.parametrize(
    ("entrada", "esperado"),
    [
        ("10", 10),
        ("  42  ", 42),
        ("-7", -7),
        ("+3", 3),
        ("4.5", 4.5),
        (" -0.25 ", -0.25),
        (7, 7),
        (4.5, 4.5),
    ],
)
def test_parse_number_aceita_inteiros_e_flutuantes(
    entrada: object, esperado: float
) -> None:
    resultado = parse_number(entrada)

    assert resultado == esperado
    assert type(resultado) is type(esperado)


@pytest.mark.parametrize("entrada", ["", "   ", "\n\t", None])
def test_parse_number_rejeita_entradas_vazias(entrada: object) -> None:
    with pytest.raises(InvalidInputError, match="vazio"):
        parse_number(entrada)


@pytest.mark.parametrize("entrada", ["abc", "12abc", "1,5", "--3", True, [1]])
def test_parse_number_rejeita_entradas_nao_numericas(entrada: object) -> None:
    with pytest.raises(InvalidInputError, match="numérico"):
        parse_number(entrada)


@pytest.mark.parametrize("entrada", ["NaN", "inf", "-inf", float("nan"), float("inf")])
def test_parse_number_rejeita_numeros_nao_finitos(entrada: object) -> None:
    with pytest.raises(InvalidInputError, match="finito"):
        parse_number(entrada)


def test_parse_number_identifica_o_campo_no_erro() -> None:
    with pytest.raises(InvalidInputError) as erro:
        parse_number("x", field="segundo número")

    assert erro.value.field == "segundo número"
    assert "segundo número" in str(erro.value)
    assert isinstance(erro.value, ValueError)


def test_parse_number_alimenta_a_soma() -> None:
    """Fluxo completo: entradas do utilizador -> validação -> adição."""

    assert add(parse_number("2"), parse_number("3.5")) == 5.5


def test_parse_number_erro_propaga_antes_da_soma() -> None:
    with pytest.raises(InvalidInputError):
        add(parse_number("dois"), parse_number("3"))
