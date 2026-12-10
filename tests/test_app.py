"""Testes do ponto de entrada da aplicação."""

import unittest
from unittest import mock

from calculadora import app
from calculadora.entrada import EntradaCalculo


def leitor_de(*respostas):
    respostas_iter = iter(respostas)
    prompts = []

    def ler(prompt):
        prompts.append(prompt)
        return next(respostas_iter)

    ler.prompts = prompts
    return ler


class MainTests(unittest.TestCase):
    def test_le_tres_valores_e_termina_com_codigo_zero(self):
        with mock.patch("builtins.input", side_effect=["8", "-", "3"]) as entrada_mock:
            codigo_saida = app.main()

        self.assertEqual(codigo_saida, 0)
        self.assertEqual(entrada_mock.call_count, 3)

    def test_aceita_leitor_injetado(self):
        ler = leitor_de("4", "/", "2")

        self.assertEqual(app.main(ler), 0)
        self.assertEqual(len(ler.prompts), 3)

    def test_nao_imprime_resultado_nem_erros(self):
        with mock.patch("builtins.input", side_effect=["2", "+", "2"]), mock.patch(
            "builtins.print"
        ) as imprime:
            app.main()

        imprime.assert_not_called()

    def test_recolhe_uma_entrada_calculo_por_execucao(self):
        with mock.patch.object(
            app, "ler_entrada", return_value=EntradaCalculo("1", "+", "1")
        ) as ler_entrada_mock:
            app.main()

        ler_entrada_mock.assert_called_once_with(None)


if __name__ == "__main__":
    unittest.main()
