"""Testes da leitura dos valores de entrada."""

import dataclasses
import unittest
from unittest import mock

from calculadora.entrada import (
    OPERADORES_VALIDOS,
    PROMPT_OPERADOR,
    PROMPT_OPERANDO_DIREITO,
    PROMPT_OPERANDO_ESQUERDO,
    EntradaCalculo,
    ler_entrada,
)


def leitor_de(*respostas):
    """Devolve um leitor que responde pela ordem dada e registra os prompts."""
    prompts = []
    respostas_iter = iter(respostas)

    def ler(prompt):
        prompts.append(prompt)
        return next(respostas_iter)

    ler.prompts = prompts
    return ler


class LerEntradaTests(unittest.TestCase):
    def test_pede_os_tres_valores_pela_ordem_definida(self):
        ler = leitor_de("7", "+", "3")

        ler_entrada(ler)

        self.assertEqual(
            ler.prompts,
            [PROMPT_OPERANDO_ESQUERDO, PROMPT_OPERADOR, PROMPT_OPERANDO_DIREITO],
        )

    def test_primeiro_prompt_pede_o_operando(self):
        ler = leitor_de("1", "+", "2")

        ler_entrada(ler)

        self.assertEqual(ler.prompts[0], "Primeiro operando: ")
        self.assertIn("Operador", ler.prompts[1])

    def test_guarda_os_tres_valores_na_estrutura_de_entrada(self):
        ler = leitor_de("12", "*", "4.5")

        entrada = ler_entrada(ler)

        self.assertIsInstance(entrada, EntradaCalculo)
        self.assertEqual(entrada, EntradaCalculo("12", "*", "4.5"))
        self.assertEqual(entrada.operando_esquerdo, "12")
        self.assertEqual(entrada.operador, "*")
        self.assertEqual(entrada.operando_direito, "4.5")

    def test_nao_valida_nem_converte_os_valores(self):
        ler = leitor_de("abc", "%", " 2.5 ")

        entrada = ler_entrada(ler)

        self.assertEqual(entrada.operando_esquerdo, "abc")
        self.assertEqual(entrada.operador, "%")
        self.assertEqual(entrada.operando_direito, " 2.5 ")

    def test_usa_input_quando_nao_e_injetado_leitor(self):
        with mock.patch("builtins.input", side_effect=["8", "-", "3"]) as entrada_mock:
            entrada = ler_entrada()

        self.assertEqual(entrada, EntradaCalculo("8", "-", "3"))
        self.assertEqual(entrada_mock.call_count, 3)
        self.assertEqual(entrada_mock.call_args_list[0].args[0], PROMPT_OPERANDO_ESQUERDO)

    def test_entrada_e_imutavel(self):
        entrada = EntradaCalculo("1", "+", "2")

        with self.assertRaises(dataclasses.FrozenInstanceError):
            entrada.operador = "-"

    def test_operadores_suportados_estao_declarados(self):
        self.assertEqual(OPERADORES_VALIDOS, ("+", "-", "*", "/"))


if __name__ == "__main__":
    unittest.main()
