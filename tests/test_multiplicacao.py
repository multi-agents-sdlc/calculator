"""Testes da operação de multiplicação da calculadora."""

import pytest

from calculadora import MENSAGEM_ENTRADA_INVALIDA, multiplicar
from calculadora.operacoes import multiplicar as multiplicar_direto


class TestMultiplicacaoSucesso:
    """Critério: dado dois números, a função devolve o produto."""

    @pytest.mark.parametrize(
        ("primeiro", "segundo", "esperado"),
        [
            (3, 4, 12),
            (0, 7, 0),
            (-2, 5, -10),
            (-3, -3, 9),
            (1, 42, 42),
        ],
    )
    def test_multiplica_inteiros(self, primeiro, segundo, esperado):
        resultado = multiplicar(primeiro, segundo)

        assert resultado == esperado
        assert isinstance(resultado, int)

    @pytest.mark.parametrize(
        ("primeiro", "segundo", "esperado"),
        [
            (2.5, 4.0, 10.0),
            (-1.5, 2.0, -3.0),
            (0.0, 9.99, 0.0),
        ],
    )
    def test_multiplica_flutuantes(self, primeiro, segundo, esperado):
        resultado = multiplicar(primeiro, segundo)

        assert resultado == pytest.approx(esperado)
        assert isinstance(resultado, float)

    def test_multiplica_flutuantes_com_dizima(self):
        assert multiplicar(0.1, 3) == pytest.approx(0.3)

    def test_multiplica_inteiro_por_flutuante(self):
        assert multiplicar(3, 2.5) == pytest.approx(7.5)

    def test_preserva_precisao_de_inteiros_grandes(self):
        grande = 10**30

        assert multiplicar(grande, grande) == 10**60

    def test_aceita_texto_numerico(self):
        assert multiplicar("3", "4") == 12
        assert multiplicar(" 2.5 ", "4") == pytest.approx(10.0)
        assert multiplicar("-6", 7) == -42

    def test_estrutura_exportada_pelo_pacote(self):
        assert multiplicar is multiplicar_direto


class TestMultiplicacaoEntradasInvalidas:
    """Critério: entradas vazias ou não numéricas devolvem mensagem de erro."""

    @pytest.mark.parametrize("entrada_vazia", ["", "   ", "\t\n"])
    def test_rejeita_texto_vazio(self, entrada_vazia):
        with pytest.raises(ValueError) as erro:
            multiplicar(entrada_vazia, 2)

        assert "está vazio" in str(erro.value)

    @pytest.mark.parametrize("entrada_nao_numerica", ["abc", "3x", "NaN!", "--2"])
    def test_rejeita_texto_nao_numerico(self, entrada_nao_numerica):
        with pytest.raises(ValueError) as erro:
            multiplicar(2, entrada_nao_numerica)

        assert "não é numérico" in str(erro.value)

    @pytest.mark.parametrize("entrada_ausente", [None, [], {}, object()])
    def test_rejeita_tipos_nao_suportados(self, entrada_ausente):
        with pytest.raises(ValueError) as erro:
            multiplicar(entrada_ausente, 2)

        assert "número inteiro ou decimal" in str(erro.value)

    @pytest.mark.parametrize("booleano", [True, False])
    def test_rejeita_booleanos(self, booleano):
        with pytest.raises(ValueError):
            multiplicar(booleano, 2)

    @pytest.mark.parametrize("nao_finito", [float("nan"), float("inf")])
    def test_rejeita_valores_nao_finitos(self, nao_finito):
        with pytest.raises(ValueError) as erro:
            multiplicar(nao_finito, 2)

        assert "finito" in str(erro.value)

    def test_mensagem_generica_esta_disponivel(self):
        assert "Entrada inválida" in MENSAGEM_ENTRADA_INVALIDA
