"""Testes unitários do módulo :mod:`calculadora.operacoes`.

Executáveis com ``pytest`` ou com ``python -m unittest discover -s tests``.
"""

from __future__ import annotations

import contextlib
import importlib.util
import io
import pathlib
import unittest

from calculadora import dividir, multiplicar, somar, subtrair

MODULE_PATH = pathlib.Path(__file__).resolve().parents[1] / "calculadora" / "operacoes.py"


class TestSomar(unittest.TestCase):
    def test_inteiros(self) -> None:
        self.assertEqual(somar(2, 3), 5)

    def test_negativos(self) -> None:
        self.assertEqual(somar(-2, -3), -5)
        self.assertEqual(somar(-2, 3), 1)

    def test_decimais(self) -> None:
        self.assertAlmostEqual(somar(0.1, 0.2), 0.3)
        self.assertEqual(somar(1.5, 2.5), 4.0)


class TestSubtrair(unittest.TestCase):
    def test_inteiros(self) -> None:
        self.assertEqual(subtrair(2, 3), -1)

    def test_resultado_negativo_com_decimais(self) -> None:
        self.assertEqual(subtrair(2.5, 4), -1.5)

    def test_negativos(self) -> None:
        self.assertEqual(subtrair(-2, -3), 1)


class TestMultiplicar(unittest.TestCase):
    def test_decimal_por_inteiro(self) -> None:
        resultado = multiplicar(2.5, 4)
        self.assertEqual(resultado, 10.0)
        self.assertIsInstance(resultado, float)

    def test_inteiros(self) -> None:
        self.assertEqual(multiplicar(3, 4), 12)

    def test_negativos_e_zero(self) -> None:
        self.assertEqual(multiplicar(-3, 4), -12)
        self.assertEqual(multiplicar(0, 5), 0)


class TestDividir(unittest.TestCase):
    def test_divisao_exata(self) -> None:
        self.assertEqual(dividir(7, 2), 3.5)

    def test_decimais(self) -> None:
        self.assertEqual(dividir(1.5, 0.5), 3.0)

    def test_negativos(self) -> None:
        self.assertEqual(dividir(-7, 2), -3.5)

    def test_divisao_por_zero_inteiro(self) -> None:
        with self.assertRaises(ZeroDivisionError):
            dividir(1, 0)

    def test_divisao_por_zero_decimal(self) -> None:
        with self.assertRaises(ZeroDivisionError):
            dividir(1, 0.0)


class TestOperandosInvalidos(unittest.TestCase):
    def test_string_levanta_type_error(self) -> None:
        for operacao in (somar, subtrair, multiplicar, dividir):
            with self.subTest(operacao=operacao.__name__):
                with self.assertRaises(TypeError):
                    operacao("abc", 2)  # type: ignore[arg-type]

    def test_none_levanta_type_error(self) -> None:
        with self.assertRaises(TypeError):
            somar(1, None)  # type: ignore[arg-type]


class TestSemEfeitosSecundarios(unittest.TestCase):
    def test_importacao_nao_imprime_nem_calcula(self) -> None:
        spec = importlib.util.spec_from_file_location("calculadora_operacoes_isolado", MODULE_PATH)
        self.assertIsNotNone(spec)
        self.assertIsNotNone(spec.loader)
        modulo = importlib.util.module_from_spec(spec)

        stdout, stderr = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            spec.loader.exec_module(modulo)

        self.assertEqual(stdout.getvalue(), "")
        self.assertEqual(stderr.getvalue(), "")
        self.assertTrue(callable(modulo.somar))
        self.assertTrue(callable(modulo.subtrair))
        self.assertTrue(callable(modulo.multiplicar))
        self.assertTrue(callable(modulo.dividir))


if __name__ == "__main__":
    unittest.main()
