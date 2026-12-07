"""Testes da operação de subtração (Task: função para subtração)."""

from __future__ import annotations

import pytest

from calculator import subtrair


class TestSubtracaoSucesso:
    def test_subtrai_dois_inteiros(self) -> None:
        """Dado dois inteiros, a função devolve a diferença entre eles."""
        assert subtrair(10, 3) == 7
        assert isinstance(subtrair(10, 3), int)

    def test_subtrai_dois_decimais(self) -> None:
        """Dado dois decimais, a função devolve a diferença entre eles."""
        assert subtrair(5.5, 2.25) == pytest.approx(3.25)

    def test_subtrai_inteiro_e_decimal(self) -> None:
        """Entradas mistas (int e float) são suportadas."""
        assert subtrair(10, 0.5) == pytest.approx(9.5)
        assert subtrair(0.5, 10) == pytest.approx(-9.5)

    def test_resultado_negativo_quando_minuendo_menor(self) -> None:
        assert subtrair(3, 10) == -7

    def test_subtracao_com_zero(self) -> None:
        assert subtrair(0, 0) == 0
        assert subtrair(7, 0) == 7
        assert subtrair(0, 7) == -7

    def test_subtracao_de_negativos(self) -> None:
        assert subtrair(-5, -3) == -2
        assert subtrair(-5, 3) == -8


class TestSubtracaoEntradasInvalidas:
    @pytest.mark.parametrize("valor_invalido", [None, "", "   ", "abc", "12a"])
    def test_rejeita_entradas_vazias_ou_nao_numericas(
        self, valor_invalido: object
    ) -> None:
        """Entradas vazias ou não numéricas devolvem mensagem de erro clara."""
        with pytest.raises(ValueError) as erro:
            subtrair(valor_invalido, 1)

        assert "Entrada" in str(erro.value)

        with pytest.raises(ValueError):
            subtrair(1, valor_invalido)

    def test_rejeita_booleano(self) -> None:
        with pytest.raises(ValueError):
            subtrair(True, 1)

    @pytest.mark.parametrize("valor_invalido", [float("nan"), float("inf")])
    def test_rejeita_numeros_nao_finitos(self, valor_invalido: float) -> None:
        with pytest.raises(ValueError):
            subtrair(valor_invalido, 1)

    def test_mensagem_de_erro_indica_o_campo(self) -> None:
        with pytest.raises(ValueError, match="subtraendo"):
            subtrair(1, None)
