"""Testes unitários das operações puras da calculadora."""

import os
import subprocess
import sys
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if RAIZ not in sys.path:
    sys.path.insert(0, RAIZ)

from calculadora.operacoes import (  # noqa: E402
    DivisaoPorZeroError,
    dividir,
    multiplicar,
    somar,
    subtrair,
)


class TestOperacoes(unittest.TestCase):
    def test_somar_inteiros(self):
        self.assertEqual(somar(7, 5), 12)

    def test_subtrair_inteiros(self):
        self.assertEqual(subtrair(7, 5), 2)

    def test_multiplicar_inteiros(self):
        self.assertEqual(multiplicar(7, 5), 35)

    def test_dividir_devolve_quociente_real(self):
        self.assertEqual(dividir(10, 4), 2.5)
        self.assertIsInstance(dividir(10, 4), float)

    def test_dividir_por_zero_levanta_excecao_de_dominio(self):
        with self.assertRaises(DivisaoPorZeroError):
            dividir(10, 0)

    def test_excecao_de_divisao_nao_e_zero_division_error(self):
        self.assertFalse(issubclass(DivisaoPorZeroError, ZeroDivisionError))
        self.assertTrue(issubclass(DivisaoPorZeroError, ArithmeticError))
        with self.assertRaises(DivisaoPorZeroError) as contexto:
            dividir(10, 0.0)
        self.assertNotIsInstance(contexto.exception, ZeroDivisionError)

    def test_multiplicar_floats_preserva_precisao_esperada(self):
        self.assertEqual(multiplicar(2.5, 4), 10.0)
        self.assertIsInstance(multiplicar(2.5, 4), float)

    def test_operacoes_aceitam_float_e_int(self):
        self.assertEqual(somar(2.5, 4), 6.5)
        self.assertEqual(subtrair(2.5, 4), -1.5)
        self.assertEqual(multiplicar(7, 0.5), 3.5)
        self.assertEqual(dividir(7.5, 2.5), 3.0)


class TestModuloPuro(unittest.TestCase):
    def test_funcoes_exportadas_pelo_pacote(self):
        import calculadora

        for nome in ("somar", "subtrair", "multiplicar", "dividir"):
            self.assertTrue(callable(getattr(calculadora, nome)))
        self.assertIs(calculadora.DivisaoPorZeroError, DivisaoPorZeroError)

    def test_importacao_nao_le_input_nem_escreve_em_stdout_stderr(self):
        codigo = (
            "import builtins\n"
            "\n"
            "def _input_proibido(*args, **kwargs):\n"
            "    raise AssertionError('input() chamado durante a importação')\n"
            "\n"
            "builtins.input = _input_proibido\n"
            "import calculadora.operacoes as operacoes\n"
            "assert operacoes.somar(1, 2) == 3\n"
        )
        ambiente = dict(os.environ)
        ambiente["PYTHONPATH"] = os.pathsep.join(
            filter(None, [RAIZ, ambiente.get("PYTHONPATH", "")])
        )
        resultado = subprocess.run(
            [sys.executable, "-c", codigo],
            capture_output=True,
            text=True,
            cwd=RAIZ,
            env=ambiente,
        )
        self.assertEqual(resultado.returncode, 0, resultado.stderr)
        self.assertEqual(resultado.stdout, "")
        self.assertEqual(resultado.stderr, "")


if __name__ == "__main__":
    unittest.main()
