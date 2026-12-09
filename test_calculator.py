"""Testes da calculadora de consola (apenas biblioteca padrão).

Execução:
    python3 -m unittest -v
"""
from __future__ import annotations

import unittest
from typing import List, Sequence, Tuple

from calculator import ErroDeDivisaoPorZero, dividir, executar, formatar


class CalculadoraTestBase(unittest.TestCase):
    """Apoia os testes com entrada/saída simuladas, sem tocar no terminal real."""

    def correr(self, respostas: Sequence[str]) -> Tuple[int, str]:
        pendentes: List[str] = list(respostas)
        linhas: List[str] = []

        def entrada(_rotulo: str = "") -> str:
            if not pendentes:
                raise EOFError
            return pendentes.pop(0)

        def saida(texto: str = "") -> None:
            linhas.append(str(texto))

        codigo = executar(entrada=entrada, saida=saida)
        return codigo, "\n".join(linhas)


class TesteMenu(CalculadoraTestBase):
    def test_menu_apresenta_todas_as_opcoes(self) -> None:
        _, saida = self.correr(["5"])

        self.assertIn("1 - Adição", saida)
        self.assertIn("2 - Subtração", saida)
        self.assertIn("3 - Multiplicação", saida)
        self.assertIn("4 - Divisão", saida)
        self.assertIn("5 - Sair", saida)

    def test_opcao_de_saida_termina_sem_erro(self) -> None:
        codigo, saida = self.correr(["5"])

        self.assertEqual(codigo, 0)
        self.assertIn("A encerrar a calculadora", saida)

    def test_opcao_invalida_informa_e_volta_ao_menu(self) -> None:
        codigo, saida = self.correr(["7", "abc", "5"])

        self.assertEqual(codigo, 0)
        self.assertIn("Opção inválida: '7'", saida)
        self.assertIn("1 - Adição", saida)


class TesteOperacoes(CalculadoraTestBase):
    def test_adicao(self) -> None:
        _, saida = self.correr(["1", "12", "8.5", "5"])

        self.assertIn("Resultado: 12 + 8.5 = 20.5", saida)

    def test_subtracao(self) -> None:
        _, saida = self.correr(["2", "15", "22", "5"])

        self.assertIn("Resultado: 15 - 22 = -7", saida)

    def test_multiplicacao(self) -> None:
        _, saida = self.correr(["3", "6", "7", "5"])

        self.assertIn("Resultado: 6 x 7 = 42", saida)

    def test_divisao(self) -> None:
        _, saida = self.correr(["4", "9", "3", "5"])

        self.assertIn("Resultado: 9 / 3 = 3", saida)

    def test_divisao_com_resultado_decimal(self) -> None:
        _, saida = self.correr(["4", "7", "2", "5"])

        self.assertIn("Resultado: 7 / 2 = 3.5", saida)

    def test_operacoes_repetidas_regressam_ao_menu(self) -> None:
        _, saida = self.correr(["1", "1", "1", "3", "2", "3", "5"])

        self.assertIn("Resultado: 1 + 1 = 2", saida)
        self.assertIn("Resultado: 2 x 3 = 6", saida)


class TesteErros(CalculadoraTestBase):
    def test_divisao_por_zero_avisa_e_mantem_aplicacao_ativa(self) -> None:
        codigo, saida = self.correr(["4", "8", "0", "5"])

        self.assertEqual(codigo, 0)
        self.assertIn("não é possível dividir por zero", saida)
        self.assertNotIn("Resultado: 8 / 0", saida)

    def test_operando_nao_numerico_pede_nova_introducao(self) -> None:
        _, saida = self.correr(["1", "doze", "12", "3", "5"])

        self.assertIn("Entrada inválida: 'doze' não é um número", saida)
        self.assertIn("Resultado: 12 + 3 = 15", saida)

    def test_divisao_rejeita_divisor_zero_na_funcao_pura(self) -> None:
        with self.assertRaises(ErroDeDivisaoPorZero):
            dividir(1, 0)

    def test_fim_da_entrada_termina_sem_erro(self) -> None:
        codigo, saida = self.correr([])

        self.assertEqual(codigo, 0)
        self.assertIn("A encerrar a calculadora", saida)


class TesteFormatacao(unittest.TestCase):
    def test_inteiros_sem_casas_decimais(self) -> None:
        self.assertEqual(formatar(3.0), "3")

    def test_decimais_preservados(self) -> None:
        self.assertEqual(formatar(3.5), "3.5")

    def test_negativos(self) -> None:
        self.assertEqual(formatar(-7.0), "-7")


if __name__ == "__main__":
    unittest.main()
