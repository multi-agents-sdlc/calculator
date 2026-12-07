"""Testes da função de adição (Task: Função para adição)."""

from __future__ import annotations

import pytest

from calculator.operations import add


@pytest.mark.parametrize(
    ("a", "b", "esperado"),
    [
        (2, 3, 5),
        (0, 0, 0),
        (-4, 1, -3),
        (-7, -3, -10),
        (1_000_000_000, 1, 1_000_000_001),
        (2.5, 0.5, 3.0),
        (0.1, 0.2, 0.30000000000000004),
        (1.5, 2, 3.5),
        (-2.5, -2.5, -5.0),
        (0, -0.5, -0.5),
    ],
)
def test_soma_de_dois_numeros_retorna_a_soma(a: float, b: float, esperado: float) -> None:
    """Dado dois números, a função deve retornar a soma desses números."""

    resultado = add(a, b)

    assert resultado == pytest.approx(esperado)
    assert type(resultado) is type(a + b)


def test_soma_de_inteiros_devolve_inteiro() -> None:
    assert add(2, 3) == 5
    assert isinstance(add(2, 3), int)


def test_soma_com_flutuante_devolve_flutuante() -> None:
    resultado = add(2, 3.0)

    assert resultado == 5.0
    assert isinstance(resultado, float)


def test_soma_e_comutativa() -> None:
    assert add(1.25, 4) == add(4, 1.25)


def test_soma_e_associativa() -> None:
    assert add(add(1, 2), 3) == add(1, add(2, 3))


def test_soma_com_identidade_neutra() -> None:
    assert add(7.5, 0) == 7.5
    assert add(0, 7.5) == 7.5


@pytest.mark.parametrize("valor_invalido", ["2", "", None, True, [1], object()])
def test_soma_rejeita_entradas_que_nao_sao_numeros(valor_invalido: object) -> None:
    """Textos, vazios e booleanos devem ser rejeitados com erro explícito."""

    with pytest.raises(TypeError):
        add(valor_invalido, 1)  # type: ignore[arg-type]

    with pytest.raises(TypeError):
        add(1, valor_invalido)  # type: ignore[arg-type]


@pytest.mark.parametrize("valor_invalido", [float("nan"), float("inf"), float("-inf")])
def test_soma_rejeita_numeros_nao_finitos(valor_invalido: float) -> None:
    with pytest.raises(ValueError):
        add(valor_invalido, 1)

    with pytest.raises(ValueError):
        add(1, valor_invalido)
