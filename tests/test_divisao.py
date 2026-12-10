"""Testes do contrato de divisão e da exceção de domínio associada."""

import unittest

from calculadora.erros import ErroDivisaoPorZero
from calculadora.operacoes import dividir


class TestDividir(unittest.TestCase):
    def test_divisao_exata_devolve_float(self) -> None:
        resultado = dividir(6, 3)

        self.assertEqual(resultado, 2.0)
        self.assertIsInstance(resultado, float)

    def test_divisao_nao_exata_respeita_tolerancia(self) -> None:
        self.assertAlmostEqual(dividir(1, 3), 0.333333, delta=1e-6)

    def test_divisao_com_operandos_decimais(self) -> None:
        self.assertAlmostEqual(dividir(1.5, 0.5), 3.0, places=9)

    def test_divisao_com_operandos_negativos(self) -> None:
        self.assertEqual(dividir(-6, 3), -2.0)
        self.assertEqual(dividir(6, -3), -2.0)
        self.assertEqual(dividir(-6, -3), 2.0)

    def test_divisao_por_zero_levanta_erro_de_dominio(self) -> None:
        with self.assertRaises(ErroDivisaoPorZero):
            dividir(5, 0)

    def test_divisao_por_zero_nao_levanta_erro_nativo(self) -> None:
        try:
            dividir(5, 0)
        except ZeroDivisionError as exc:  # pragma: no cover - falha explícita
            self.fail(f"ZeroDivisionError nativo propagou: {exc!r}")
        except ErroDivisaoPorZero as exc:
            self.assertNotIsInstance(exc, ZeroDivisionError)
            self.assertEqual(str(exc), "Erro: divisão por zero")
        else:  # pragma: no cover - falha explícita
            self.fail("dividir(5, 0) não levantou qualquer exceção")

    def test_divisao_de_zero_por_zero_levanta_erro_de_dominio(self) -> None:
        with self.assertRaises(ErroDivisaoPorZero):
            dividir(0, 0)

    def test_divisao_por_zero_em_ponto_flutuante_levanta_erro_de_dominio(
        self,
    ) -> None:
        with self.assertRaises(ErroDivisaoPorZero):
            dividir(5, 0.0)

    def test_calculos_repetidos_sao_deterministicos(self) -> None:
        primeiro = dividir(10, 4)
        segundo = dividir(10, 4)

        self.assertEqual(primeiro, segundo)


if __name__ == "__main__":  # pragma: no cover
    unittest.main()
