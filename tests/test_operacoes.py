"""Testes unitários do núcleo aritmético puro ``calculadora.operacoes``.

Executar com:

    python -m unittest discover -s tests
"""

import contextlib
import doctest
import io
import unittest

from calculadora import operacoes
from calculadora.operacoes import multiplicar, somar, subtrair


class TestSomar(unittest.TestCase):
    def test_inteiros(self):
        self.assertEqual(somar(2, 3), 5)

    def test_resultado_e_int_quando_ambos_sao_inteiros(self):
        resultado = somar(2, 3)
        self.assertIsInstance(resultado, int)

    def test_decimais(self):
        self.assertEqual(somar(1.5, 2.25), 3.75)

    def test_resultado_e_float_quando_um_operando_e_decimal(self):
        self.assertIsInstance(somar(2, 0.5), float)
        self.assertIsInstance(somar(0.5, 2), float)

    def test_operandos_negativos(self):
        self.assertEqual(somar(-4, 1), -3)
        self.assertEqual(somar(-4, -1), -5)

    def test_identidade_com_zero(self):
        self.assertEqual(somar(7, 0), 7)
        self.assertEqual(somar(0.0, 7), 7.0)

    def test_comutatividade(self):
        self.assertEqual(somar(2, 3), somar(3, 2))


class TestSubtrair(unittest.TestCase):
    def test_resultado_negativo(self):
        self.assertEqual(subtrair(3, 5), -2)

    def test_resultado_e_int_quando_ambos_sao_inteiros(self):
        self.assertIsInstance(subtrair(3, 5), int)

    def test_decimais(self):
        self.assertAlmostEqual(subtrair(2.5, 1.25), 1.25)

    def test_resultado_e_float_quando_um_operando_e_decimal(self):
        self.assertIsInstance(subtrair(3, 1.0), float)

    def test_operandos_negativos(self):
        self.assertEqual(subtrair(-3, -8), 5)
        self.assertEqual(subtrair(-1.5, 2.5), -4.0)

    def test_nao_e_comutativa(self):
        self.assertEqual(subtrair(3, 5), -subtrair(5, 3))


class TestMultiplicar(unittest.TestCase):
    def test_inteiro_por_decimal(self):
        self.assertEqual(multiplicar(4, 2.5), 10.0)

    def test_resultado_e_float_quando_um_operando_e_decimal(self):
        self.assertIsInstance(multiplicar(4, 2.5), float)

    def test_inteiros(self):
        self.assertEqual(multiplicar(6, 7), 42)
        self.assertIsInstance(multiplicar(6, 7), int)

    def test_operandos_negativos(self):
        self.assertEqual(multiplicar(-2, 3), -6)
        self.assertEqual(multiplicar(-2, -3), 6)

    def test_decimais_negativos(self):
        self.assertAlmostEqual(multiplicar(-1.5, 2.0), -3.0)

    def test_elemento_neutro(self):
        self.assertEqual(multiplicar(9, 1), 9)
        self.assertEqual(multiplicar(9, 1.0), 9.0)

    def test_elemento_absorvente(self):
        self.assertEqual(multiplicar(9, 0), 0)


class TestFuncoesSaoPuras(unittest.TestCase):
    """As funções não escrevem em stdout nem em stderr."""

    def test_nenhum_output_em_stdout_ou_stderr(self):
        stdout = io.StringIO()
        stderr = io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            somar(2, 3)
            subtrair(3, 5)
            multiplicar(4, 2.5)
        self.assertEqual(stdout.getvalue(), "")
        self.assertEqual(stderr.getvalue(), "")

    def test_resultado_deterministico_sem_estado_acumulado(self):
        primeira_soma = somar(2, 3)
        primeira_diferenca = subtrair(3, 5)
        primeiro_produto = multiplicar(4, 2.5)

        self.assertEqual(somar(2, 3), primeira_soma)
        self.assertEqual(subtrair(3, 5), primeira_diferenca)
        self.assertEqual(multiplicar(4, 2.5), primeiro_produto)

    def test_nao_muta_argumentos(self):
        valores = [2, 3]
        somar(*valores)
        self.assertEqual(valores, [2, 3])


class TestDocstrings(unittest.TestCase):
    """Os exemplos das docstrings mantêm-se corretos."""

    def test_exemplos_das_docstrings(self):
        resultados = doctest.testmod(operacoes, verbose=False)
        self.assertEqual(resultados.failed, 0)
        self.assertGreater(resultados.attempted, 0)


if __name__ == "__main__":
    unittest.main()
