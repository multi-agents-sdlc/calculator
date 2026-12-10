"""Testes unitários das operações aritméticas puras e do dispatch de operadores."""

from __future__ import annotations

import ast
import inspect
import unittest

from calculadora import operacoes
from calculadora.operacoes import (
    OPERACOES,
    OPERADORES_SUPORTADOS,
    dividir,
    formatar_resultado,
    multiplicar,
    obter_operacao,
    somar,
    subtrair,
)


class TestOperacoesAritmeticas(unittest.TestCase):
    """As quatro operações sobre operandos inteiros e decimais."""

    def test_somar_inteiros(self) -> None:
        self.assertEqual(somar(7, 5), 12)

    def test_subtrair_inteiros(self) -> None:
        self.assertEqual(subtrair(7, 5), 2)

    def test_multiplicar_inteiros(self) -> None:
        self.assertEqual(multiplicar(7, 5), 35)

    def test_dividir_devolve_virgula_flutuante(self) -> None:
        resultado = dividir(7, 5)
        self.assertEqual(resultado, 1.4)
        self.assertIsInstance(resultado, float)

    def test_operandos_negativos_e_decimais(self) -> None:
        self.assertEqual(somar(-3.5, 2), -1.5)
        self.assertEqual(multiplicar(-3.5, 2), -7.0)

    def test_dividir_por_zero_levanta_erro(self) -> None:
        with self.assertRaises(ZeroDivisionError):
            dividir(8, 0)

    def test_somar_inteiros_preserva_inteiro(self) -> None:
        self.assertIsInstance(somar(7, 5), int)


class TestDispatchOperadores(unittest.TestCase):
    """Mapeamento entre operador textual e função pura."""

    def test_operador_multiplicacao_resolve_multiplicar(self) -> None:
        self.assertIs(obter_operacao("*"), multiplicar)

    def test_todos_os_operadores_suportados_estao_mapeados(self) -> None:
        self.assertEqual(set(OPERADORES_SUPORTADOS), {"+", "-", "*", "/"})
        self.assertIs(obter_operacao("+"), somar)
        self.assertIs(obter_operacao("-"), subtrair)
        self.assertIs(obter_operacao("/"), dividir)
        self.assertEqual(set(OPERACOES), set(OPERADORES_SUPORTADOS))

    def test_operador_desconhecido_nao_e_resolvido_silenciosamente(self) -> None:
        for operador in ("%", "^", "//", "", "x"):
            with self.subTest(operador=operador):
                with self.assertRaises(ValueError):
                    obter_operacao(operador)


class TestFormatacaoResultado(unittest.TestCase):
    """Conversão do resultado para texto, sem sufixo ``.0`` desnecessário."""

    def test_inteiro_sem_sufixo(self) -> None:
        self.assertEqual(formatar_resultado(12), "12")
        self.assertEqual(formatar_resultado(35), "35")
        self.assertEqual(formatar_resultado(35.0), "35")

    def test_decimal_mantem_parte_fracionaria(self) -> None:
        self.assertEqual(formatar_resultado(1.4), "1.4")
        self.assertEqual(formatar_resultado(-1.5), "-1.5")

    def test_negativo_inteiro_sem_sufixo(self) -> None:
        self.assertEqual(formatar_resultado(-7.0), "-7")


class TestModuloPuro(unittest.TestCase):
    """O módulo de operações não pode fazer entrada/saída."""

    def setUp(self) -> None:
        self.arvore = ast.parse(inspect.getsource(operacoes))

    def _chamadas(self) -> set:
        nomes = set()
        for no in ast.walk(self.arvore):
            if isinstance(no, ast.Call):
                if isinstance(no.func, ast.Name):
                    nomes.add(no.func.id)
                elif isinstance(no.func, ast.Attribute):
                    nomes.add(no.func.attr)
        return nomes

    def test_sem_print_nem_input(self) -> None:
        chamadas = self._chamadas()
        self.assertNotIn("print", chamadas)
        self.assertNotIn("input", chamadas)

    def test_sem_acesso_a_sys(self) -> None:
        nomes = {no.id for no in ast.walk(self.arvore) if isinstance(no, ast.Name)}
        atributos = {
            no.attr for no in ast.walk(self.arvore) if isinstance(no, ast.Attribute)
        }
        self.assertNotIn("sys", nomes)
        self.assertNotIn("stdin", atributos)
        self.assertNotIn("stdout", atributos)


if __name__ == "__main__":
    unittest.main()
