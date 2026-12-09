"""Testes da calculadora de consola.

Correr com: ``python3 -m unittest -v``
"""

from __future__ import annotations

import unittest
from unittest import mock

from calculadora import (
    MENU,
    MENSAGEM_DIVISAO_POR_ZERO,
    MENSAGEM_ENTRADA_INVALIDA,
    MENSAGEM_OPCAO_INVALIDA,
    dividir,
    executar_calculadora,
    formatar_numero,
    main,
    multiplicar,
    somar,
    subtrair,
    texto_menu,
)


class LeitorFake:
    """Devolve respostas pré-definidas e simula o fim da entrada padrão."""

    def __init__(self, respostas):
        self._respostas = list(respostas)
        self.prompts = []

    def __call__(self, rotulo: str = "") -> str:
        self.prompts.append(rotulo)
        if not self._respostas:
            raise EOFError("sem mais entrada")
        return self._respostas.pop(0)


class EscritorFake:
    """Acumula as linhas escritas pela aplicação."""

    def __init__(self):
        self.linhas = []

    def __call__(self, texto: str = "") -> None:
        self.linhas.append(texto)

    @property
    def texto(self) -> str:
        return "\n".join(self.linhas)


def correr(respostas):
    """Executa a calculadora com entrada/saída falsas e devolve a saída."""
    escritor = EscritorFake()
    executar_calculadora(LeitorFake(respostas), escritor)
    return escritor


class OperacoesTest(unittest.TestCase):
    def test_adicao(self):
        self.assertEqual(somar(2, 3), 5)
        self.assertEqual(somar(-1.5, 1.5), 0)

    def test_subtracao(self):
        self.assertEqual(subtrair(10, 4), 6)
        self.assertEqual(subtrair(3, 3), 0)

    def test_multiplicacao(self):
        self.assertEqual(multiplicar(7, 6), 42)
        self.assertEqual(multiplicar(2.5, 4), 10)

    def test_divisao(self):
        self.assertEqual(dividir(8, 2), 4)
        self.assertAlmostEqual(dividir(1, 3), 0.3333333333, places=9)

    def test_divisao_por_zero_levanta_erro(self):
        with self.assertRaises(ZeroDivisionError):
            dividir(5, 0)


class MenuTest(unittest.TestCase):
    def test_menu_lista_todas_as_opcoes(self):
        menu = texto_menu()
        for rotulo in ("Adição", "Subtração", "Multiplicação", "Divisão", "Sair"):
            self.assertIn(rotulo, menu)

    def test_menu_mostra_cinco_opcoes(self):
        self.assertEqual(len(MENU), 5)
        self.assertEqual(MENU["0"], "Sair")


class FormatoTest(unittest.TestCase):
    def test_inteiros_sem_casas_decimais(self):
        self.assertEqual(formatar_numero(4.0), "4")

    def test_decimais_legiveis(self):
        self.assertEqual(formatar_numero(2.5), "2.5")


class FluxoInterativoTest(unittest.TestCase):
    def assert_saida_contem_menu(self, saida):
        self.assertIn("=== Calculadora ===", saida.texto)
        self.assertIn("1 - Adição", saida.texto)

    def test_menu_apresentado_na_iniciacao(self):
        saida = correr(["0"])
        self.assert_saida_contem_menu(saida)

    def test_adicao_apresenta_soma_e_volta_ao_menu(self):
        saida = correr(["1", "2", "3", "0"])
        self.assertIn("Resultado: 2 + 3 = 5", saida.texto)
        self.assertGreaterEqual(saida.texto.count("=== Calculadora ==="), 2)

    def test_subtracao_apresenta_diferenca(self):
        saida = correr(["2", "10", "4", "0"])
        self.assertIn("Resultado: 10 - 4 = 6", saida.texto)

    def test_multiplicacao_apresenta_produto(self):
        saida = correr(["3", "7", "6", "0"])
        self.assertIn("Resultado: 7 * 6 = 42", saida.texto)

    def test_divisao_apresenta_quociente(self):
        saida = correr(["4", "8", "2", "0"])
        self.assertIn("Resultado: 8 / 2 = 4", saida.texto)

    def test_divisao_por_zero_avisa_e_mantem_aplicacao_ativa(self):
        saida = correr(["4", "5", "0", "0"])
        self.assertIn(MENSAGEM_DIVISAO_POR_ZERO, saida.texto)
        self.assertNotIn("Resultado:", saida.texto)
        self.assertIn("A sair da calculadora", saida.texto)

    def test_entrada_nao_numerica_pede_nova_introducao(self):
        saida = correr(["1", "abc", "2", "3", "0"])
        self.assertIn(MENSAGEM_ENTRADA_INVALIDA, saida.texto)
        self.assertIn("Resultado: 2 + 3 = 5", saida.texto)

    def test_segundo_operando_nao_numerico_pede_nova_introducao(self):
        saida = correr(["2", "10", "xpto", "4", "0"])
        self.assertIn(MENSAGEM_ENTRADA_INVALIDA, saida.texto)
        self.assertIn("Resultado: 10 - 4 = 6", saida.texto)

    def test_opcao_invalida_informa_e_mostra_menu_de_novo(self):
        saida = correr(["9", "0"])
        self.assertIn(MENSAGEM_OPCAO_INVALIDA, saida.texto)
        self.assertGreaterEqual(saida.texto.count("=== Calculadora ==="), 2)

    def test_opcao_de_saida_termina_sem_operacoes_pendentes(self):
        leitor = LeitorFake(["0"])
        escritor = EscritorFake()
        executar_calculadora(leitor, escritor)
        self.assertIn("A sair da calculadora", escritor.texto)
        self.assertNotIn("Resultado:", escritor.texto)
        # A aplicação termina imediatamente, sem pedir operandos.
        self.assertEqual(leitor.prompts, ["Opção: "])

    def test_virgula_como_separador_decimal(self):
        saida = correr(["1", "1,5", "2,5", "0"])
        self.assertIn("Resultado: 1.5 + 2.5 = 4", saida.texto)

    def test_fim_de_entrada_propaga_eof(self):
        with self.assertRaises(EOFError):
            executar_calculadora(LeitorFake(["1"]), EscritorFake())


class EntradaPrincipalTest(unittest.TestCase):
    def test_main_termina_sem_erro_em_fim_de_entrada(self):
        with mock.patch("calculadora.executar_calculadora", side_effect=EOFError):
            self.assertEqual(main(), 0)

    def test_main_termina_sem_erro_com_interrupcao_do_utilizador(self):
        with mock.patch("calculadora.executar_calculadora", side_effect=KeyboardInterrupt):
            self.assertEqual(main(), 0)


if __name__ == "__main__":
    unittest.main()
