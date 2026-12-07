"""Testes da função ``sqrt`` (raiz quadrada).

Cobrem os critérios de aceitação:
- número positivo devolve a raiz quadrada;
- entradas inteiras e flutuantes são aceites;
- entradas vazias ou não numéricas devolvem mensagem de erro.
"""

import math
import unittest

from calculator import InvalidInputError, MathDomainError, sqrt


class SqrtPositiveNumbersTest(unittest.TestCase):
    """Dado um número positivo, devolver a raiz quadrada."""

    def test_quadrados_perfeitos_inteiros(self):
        self.assertEqual(sqrt(9), 3.0)
        self.assertEqual(sqrt(0), 0.0)
        self.assertEqual(sqrt(1), 1.0)
        self.assertEqual(sqrt(144), 12.0)

    def test_quadrado_perfeito_grande(self):
        self.assertEqual(sqrt(10_000), 100.0)

    def test_numero_flutuante(self):
        self.assertEqual(sqrt(2.25), 1.5)
        self.assertAlmostEqual(sqrt(2.0), math.sqrt(2.0), places=12)

    def test_resultado_e_sempre_float(self):
        self.assertIsInstance(sqrt(16), float)

    def test_estabilidade_numerica(self):
        for value in (0.0001, 0.5, 1.5, 987_654.321):
            self.assertAlmostEqual(sqrt(value), math.sqrt(value), places=12)


class SqrtTextInputTest(unittest.TestCase):
    """Entradas textuais numéricas devem ser aceites (inteiras e flutuantes)."""

    def test_string_inteira(self):
        self.assertEqual(sqrt("49"), 7.0)

    def test_string_flutuante(self):
        self.assertEqual(sqrt("6.25"), 2.5)

    def test_string_com_espacos(self):
        self.assertEqual(sqrt("  81  "), 9.0)


class SqrtInvalidInputTest(unittest.TestCase):
    """Entradas vazias ou não numéricas devolvem mensagem de erro."""

    def test_string_vazia(self):
        with self.assertRaises(InvalidInputError) as ctx:
            sqrt("")
        self.assertIn("não pode estar vazio", str(ctx.exception))

    def test_string_apenas_espacos(self):
        with self.assertRaises(InvalidInputError):
            sqrt("   ")

    def test_texto_nao_numerico(self):
        with self.assertRaises(InvalidInputError) as ctx:
            sqrt("abc")
        self.assertIn("número válido", str(ctx.exception))

    def test_none(self):
        with self.assertRaises(InvalidInputError):
            sqrt(None)

    def test_booleano_nao_e_numero(self):
        with self.assertRaises(InvalidInputError):
            sqrt(True)

    def test_nan_e_infinito(self):
        for value in (float("nan"), float("inf"), float("-inf")):
            with self.subTest(value=value):
                with self.assertRaises(InvalidInputError):
                    sqrt(value)


class SqrtDomainTest(unittest.TestCase):
    """Números negativos não têm raiz quadrada real."""

    def test_negativo_inteiro(self):
        with self.assertRaises(MathDomainError) as ctx:
            sqrt(-4)
        self.assertIn("negativo", str(ctx.exception))

    def test_negativo_flutuante(self):
        with self.assertRaises(MathDomainError):
            sqrt(-0.5)

    def test_negativo_textual(self):
        with self.assertRaises(MathDomainError):
            sqrt("-16")


if __name__ == "__main__":
    unittest.main()
