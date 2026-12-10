"""Testes unitários do núcleo aritmético puro (``calculadora.operacoes``).

Cada classe cobre um critério de aceitação da task: resultados corretos,
suporte a negativos e decimais, contrato de tipos, pureza (sem output em
stdout/stderr) e determinismo (sem estado acumulado).

O módulo corre com ``python -m unittest discover -s tests`` (o contrato do
CI em ``.github/workflows/ci.yml``), mas também directamente por ficheiro ou
a partir de outra directoria. Para isso garante-se, antes de importar o
pacote, que a raiz do repositório está em ``sys.path``.
"""

import contextlib
import doctest
import importlib
import io
import os
import sys
import unittest

_RAIZ_REPOSITORIO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _RAIZ_REPOSITORIO not in sys.path:
    sys.path.insert(0, _RAIZ_REPOSITORIO)

from calculadora import operacoes  # noqa: E402  (import após ajuste de sys.path)
from calculadora.operacoes import multiplicar, somar, subtrair  # noqa: E402


class TestSomar(unittest.TestCase):
    """Critério: `somar(2, 3)` devolve 5."""

    def test_inteiros_positivos(self):
        self.assertEqual(somar(2, 3), 5)

    def test_resultado_e_int_quando_ambos_operandos_sao_int(self):
        resultado = somar(2, 3)
        self.assertEqual(resultado, 5)
        self.assertIsInstance(resultado, int)
        self.assertNotIsInstance(resultado, float)

    def test_decimais(self):
        resultado = somar(1.5, 2.25)
        self.assertEqual(resultado, 3.75)
        self.assertIsInstance(resultado, float)

    def test_misto_int_float_devolve_float(self):
        resultado = somar(2, 0.5)
        self.assertEqual(resultado, 2.5)
        self.assertIsInstance(resultado, float)

    def test_negativos(self):
        self.assertEqual(somar(-4, -6), -10)
        self.assertEqual(somar(-2, 5), 3)

    def test_negativos_decimais(self):
        resultado = somar(-1.5, 0.5)
        self.assertEqual(resultado, -1.0)
        self.assertIsInstance(resultado, float)

    def test_elemento_neutro(self):
        self.assertEqual(somar(7, 0), 7)
        self.assertEqual(somar(0.0, 2.5), 2.5)

    def test_comutatividade(self):
        self.assertEqual(somar(2, 3), somar(3, 2))

    def test_inteiros_grandes_preservam_exatidao(self):
        resultado = somar(2 ** 64, 1)
        self.assertEqual(resultado, 2 ** 64 + 1)
        self.assertIsInstance(resultado, int)


class TestSubtrair(unittest.TestCase):
    """Critério: `subtrair(3, 5)` devolve -2 (negativos suportados)."""

    def test_resultado_negativo(self):
        self.assertEqual(subtrair(3, 5), -2)

    def test_resultado_e_int_quando_ambos_operandos_sao_int(self):
        resultado = subtrair(3, 5)
        self.assertEqual(resultado, -2)
        self.assertIsInstance(resultado, int)
        self.assertNotIsInstance(resultado, float)

    def test_resultado_positivo(self):
        self.assertEqual(subtrair(10, 4), 6)

    def test_negativos(self):
        self.assertEqual(subtrair(-3, -5), 2)
        self.assertEqual(subtrair(-3, 5), -8)

    def test_decimais(self):
        resultado = subtrair(2.5, 1.25)
        self.assertEqual(resultado, 1.25)
        self.assertIsInstance(resultado, float)

    def test_negativos_decimais(self):
        resultado = subtrair(-1.5, 2.5)
        self.assertEqual(resultado, -4.0)
        self.assertIsInstance(resultado, float)

    def test_nao_e_comutativa(self):
        self.assertNotEqual(subtrair(3, 5), subtrair(5, 3))

    def test_zero(self):
        self.assertEqual(subtrair(0, 0), 0)
        self.assertEqual(subtrair(0, 2.5), -2.5)


class TestMultiplicar(unittest.TestCase):
    """Critério: `multiplicar(4, 2.5)` devolve 10.0."""

    def test_decimal_com_inteiro(self):
        resultado = multiplicar(4, 2.5)
        self.assertEqual(resultado, 10.0)
        self.assertIsInstance(resultado, float)

    def test_inteiros(self):
        resultado = multiplicar(6, 7)
        self.assertEqual(resultado, 42)
        self.assertIsInstance(resultado, int)
        self.assertNotIsInstance(resultado, float)

    def test_negativos(self):
        self.assertEqual(multiplicar(-2, 3), -6)
        self.assertEqual(multiplicar(-2, -3), 6)

    def test_decimais(self):
        self.assertEqual(multiplicar(0.5, 0.5), 0.25)
        self.assertEqual(multiplicar(-1.5, 2), -3.0)

    def test_decimais_negativos(self):
        resultado = multiplicar(-1.5, -2.5)
        self.assertEqual(resultado, 3.75)
        self.assertIsInstance(resultado, float)

    def test_elemento_absorvente(self):
        self.assertEqual(multiplicar(123, 0), 0)
        self.assertEqual(multiplicar(123, 0.0), 0.0)

    def test_comutatividade(self):
        self.assertEqual(multiplicar(4, 2.5), multiplicar(2.5, 4))


class TestFuncoesSaoPuras(unittest.TestCase):
    """Critério: importar e chamar as funções não produz output."""

    def test_importacao_nao_produz_output(self):
        stdout = io.StringIO()
        stderr = io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            importlib.reload(operacoes)
        self.assertEqual(stdout.getvalue(), "")
        self.assertEqual(stderr.getvalue(), "")

    def test_chamadas_nao_produzem_output(self):
        stdout = io.StringIO()
        stderr = io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            somar(2, 3)
            subtrair(3, 5)
            multiplicar(4, 2.5)
        self.assertEqual(stdout.getvalue(), "")
        self.assertEqual(stderr.getvalue(), "")

    def test_operandos_nao_sao_mutados(self):
        class InteiroAuditavel(int):
            pass

        a = InteiroAuditavel(4)
        b = InteiroAuditavel(2)
        somar(a, b)
        subtrair(a, b)
        multiplicar(a, b)
        self.assertEqual(int(a), 4)
        self.assertEqual(int(b), 2)

    def test_resultado_deterministico_sem_estado_acumulado(self):
        # Duas execuções do mesmo cálculo devolvem o mesmo valor.
        self.assertEqual(somar(2, 3), somar(2, 3))
        self.assertEqual(subtrair(3, 5), subtrair(3, 5))
        self.assertEqual(multiplicar(4, 2.5), multiplicar(4, 2.5))
        # Chamadas intercaladas não contaminam as chamadas seguintes.
        primeira = multiplicar(4, 2.5)
        somar(1000, 2000)
        subtrair(-7, 7)
        multiplicar(1.5, 2)
        self.assertEqual(multiplicar(4, 2.5), primeira)

    def test_tipos_de_resultado_sao_estaveis_entre_chamadas(self):
        for _ in range(3):
            self.assertIsInstance(somar(2, 3), int)
            self.assertIsInstance(multiplicar(4, 2.5), float)


class TestDocstrings(unittest.TestCase):
    """Os exemplos documentados têm de corresponder ao comportamento real."""

    def test_doctests(self):
        resultado = doctest.testmod(operacoes)
        self.assertEqual(resultado.failed, 0)
        self.assertGreater(resultado.attempted, 0)


class TestValidacaoForaDoAmbito(unittest.TestCase):
    """A validação de entrada pertence à camada de consola, não ao núcleo."""

    def test_operando_nao_numerico_propaga_type_error(self):
        for funcao in (somar, subtrair, multiplicar):
            with self.assertRaises(TypeError):
                funcao("abc", 1)


if __name__ == "__main__":
    unittest.main()
