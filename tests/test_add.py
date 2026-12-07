"""Testes da operação de adição."""

from __future__ import annotations

import unittest

from calculator import CalculatorError, InvalidOperandError, add


class AddWithIntegersTest(unittest.TestCase):
    def test_soma_dois_inteiros_positivos(self) -> None:
        self.assertEqual(add(2, 3), 5)

    def test_soma_com_zero_devolve_o_outro_operando(self) -> None:
        self.assertEqual(add(0, 7), 7)
        self.assertEqual(add(7, 0), 7)

    def test_soma_de_inteiros_negativos(self) -> None:
        self.assertEqual(add(-4, -6), -10)

    def test_soma_com_sinais_opostos(self) -> None:
        self.assertEqual(add(-5, 5), 0)

    def test_preserva_tipo_inteiro(self) -> None:
        resultado = add(2, 3)
        self.assertIsInstance(resultado, int)
        self.assertNotIsInstance(resultado, float)

    def test_preserva_precisao_de_inteiros_grandes(self) -> None:
        grande = 2**63
        self.assertEqual(add(grande, 1), grande + 1)


class AddWithFloatsTest(unittest.TestCase):
    def test_soma_dois_flutuantes(self) -> None:
        self.assertAlmostEqual(add(1.5, 2.25), 3.75)

    def test_soma_de_flutuantes_negativos(self) -> None:
        self.assertAlmostEqual(add(-1.5, -0.5), -2.0)

    def test_soma_mista_devolve_flutuante(self) -> None:
        resultado = add(1, 2.5)
        self.assertAlmostEqual(resultado, 3.5)
        self.assertIsInstance(resultado, float)

    def test_soma_mista_na_ordem_inversa(self) -> None:
        self.assertAlmostEqual(add(2.5, 1), 3.5)

    def test_soma_de_flutuantes_com_arredondamento(self) -> None:
        # 0.1 + 0.2 == 0.30000000000000004; comparação tolerante ao erro binário.
        self.assertAlmostEqual(add(0.1, 0.2), 0.3)


class AddInvalidOperandTest(unittest.TestCase):
    def test_texto_numerico_e_rejeitado(self) -> None:
        with self.assertRaises(InvalidOperandError):
            add("1", 2)  # type: ignore[arg-type]

    def test_texto_nao_numerico_e_rejeitado(self) -> None:
        with self.assertRaises(InvalidOperandError):
            add(1, "abc")  # type: ignore[arg-type]

    def test_none_e_rejeitado(self) -> None:
        with self.assertRaises(InvalidOperandError):
            add(None, 2)  # type: ignore[arg-type]

    def test_booleano_e_rejeitado(self) -> None:
        # bool é subclasse de int; True + True não é uma soma pretendida.
        with self.assertRaises(InvalidOperandError):
            add(True, 1)  # type: ignore[arg-type]

    def test_sequencias_sao_rejeitadas(self) -> None:
        for invalido in ([], (1,), {"a": 1}, {1, 2}):
            with self.subTest(operando=invalido):
                with self.assertRaises(InvalidOperandError):
                    add(invalido, 2)  # type: ignore[arg-type]

    def test_erro_identifica_o_operando_e_o_valor(self) -> None:
        with self.assertRaises(InvalidOperandError) as contexto:
            add(1, None)  # type: ignore[arg-type]

        erro = contexto.exception
        self.assertEqual(erro.operand_name, "right")
        self.assertIsNone(erro.value)
        self.assertIn("right", str(erro))
        self.assertIn("NoneType", str(erro))

    def test_erro_e_do_dominio_e_do_tipo_python_esperado(self) -> None:
        with self.assertRaises(CalculatorError):
            add("x", 2)  # type: ignore[arg-type]
        with self.assertRaises(TypeError):
            add("x", 2)  # type: ignore[arg-type]

    def test_ambos_invalidos_reporta_o_primeiro_operando(self) -> None:
        with self.assertRaises(InvalidOperandError) as contexto:
            add("x", None)  # type: ignore[arg-type]

        self.assertEqual(contexto.exception.operand_name, "left")


class AddContractTest(unittest.TestCase):
    def test_e_comutativa(self) -> None:
        self.assertAlmostEqual(add(3, 1.5), add(1.5, 3))

    def test_e_associativa(self) -> None:
        self.assertAlmostEqual(add(add(1, 2), 3), add(1, add(2, 3)))

    def test_nao_altera_os_operandos(self) -> None:
        esquerda, direita = 2, 3
        add(esquerda, direita)
        self.assertEqual((esquerda, direita), (2, 3))


if __name__ == "__main__":
    unittest.main()
