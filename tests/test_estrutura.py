"""Testes da estrutura do pacote e do contrato público das operações."""

from __future__ import annotations

import importlib
import inspect
import unittest
from pathlib import Path

FICHEIROS_DO_PACOTE = ("__init__.py", "__main__.py", "cli.py", "operacoes.py")
OPERACOES = ("somar", "subtrair", "multiplicar", "dividir")


class TestEstruturaPacote(unittest.TestCase):
    """O pacote existe com módulos dedicados e sem lógica de cálculo no entrypoint."""

    def test_ficheiros_do_pacote_existem(self) -> None:
        pacote = importlib.import_module("calculadora")
        pasta = Path(inspect.getfile(pacote)).parent

        existentes = {caminho.name for caminho in pasta.iterdir()}
        for nome in FICHEIROS_DO_PACOTE:
            with self.subTest(ficheiro=nome):
                self.assertIn(nome, existentes, f"calculadora/{nome} deve existir")

    def test_entrypoint_delega_na_cli_sem_logica_de_calculo(self) -> None:
        entrypoint = importlib.import_module("calculadora.__main__")
        conteudo = Path(inspect.getfile(entrypoint)).read_text(encoding="utf-8")

        self.assertIn("from calculadora.cli import main", conteudo)
        self.assertIn("main()", conteudo)


class TestContratoOperacoes(unittest.TestCase):
    """Assinatura pública das quatro operações aritméticas."""

    def test_funcoes_de_operacao_existem_com_dois_operandos(self) -> None:
        operacoes = importlib.import_module("calculadora.operacoes")

        for nome in OPERACOES:
            with self.subTest(operacao=nome):
                funcao = getattr(operacoes, nome)
                self.assertTrue(callable(funcao))
                parametros = list(inspect.signature(funcao).parameters.values())
                self.assertEqual([p.name for p in parametros], ["a", "b"])
                for parametro in parametros:
                    self.assertIn(parametro.annotation, ("Numero", operacoes.Numero))

    def test_operacoes_estao_exportadas_no_pacote(self) -> None:
        calculadora = importlib.import_module("calculadora")

        for nome in OPERACOES:
            with self.subTest(operacao=nome):
                self.assertTrue(hasattr(calculadora, nome))
                self.assertIn(nome, calculadora.__all__)


class TestCliSemCalculo(unittest.TestCase):
    """A CLI delega as operações no módulo de operações."""

    def test_operacoes_suportadas_apontam_para_o_modulo_de_operacoes(self) -> None:
        cli = importlib.import_module("calculadora.cli")
        operacoes = importlib.import_module("calculadora.operacoes")

        self.assertTrue(callable(cli.main))
        self.assertEqual(list(cli.OPERACOES_SUPORTADAS), ["+", "-", "*", "/"])
        self.assertIn("q", cli.COMANDOS_SAIDA)

        for simbolo, funcao in cli.OPERACOES_SUPORTADAS.items():
            with self.subTest(simbolo=simbolo):
                self.assertIs(funcao, getattr(operacoes, funcao.__name__))


if __name__ == "__main__":
    unittest.main()
