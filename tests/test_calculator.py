"""Testes da calculadora de consola.

Executar a partir da raiz do repositório:
    python3 -m unittest discover -s tests -v
"""

from __future__ import annotations

import io
import unittest
from decimal import Decimal

import calculator


def run_calculator(script: str) -> tuple[int, str]:
    """Corre a calculadora com um guião de linhas e devolve (código, saída)."""

    outstream = io.StringIO()
    status = calculator.run(instream=io.StringIO(script), outstream=outstream)
    return status, outstream.getvalue()


class MenuTest(unittest.TestCase):
    def test_menu_lista_todas_as_opcoes(self) -> None:
        status, output = run_calculator("5\n")

        self.assertEqual(status, 0)
        self.assertIn(calculator.MENU_TITLE, output)
        self.assertIn("1 - Adição", output)
        self.assertIn("2 - Subtração", output)
        self.assertIn("3 - Multiplicação", output)
        self.assertIn("4 - Divisão", output)
        self.assertIn("5 - Sair", output)


class ArithmeticTest(unittest.TestCase):
    def test_adicao_presenta_soma_e_volta_ao_menu(self) -> None:
        status, output = run_calculator("1\n5\n3\n5\n")

        self.assertEqual(status, 0)
        self.assertIn("Resultado (Adição): 8", output)
        # Depois da operação o ciclo volta a pedir uma opção do menu.
        self.assertEqual(output.count(calculator.PROMPT_CHOICE), 2)
        self.assertIn(calculator.MESSAGE_FAREWELL, output)

    def test_subtracao_presenta_diferenca(self) -> None:
        _, output = run_calculator("2\n5\n3\n5\n")

        self.assertIn("Resultado (Subtração): 2", output)

    def test_multiplicacao_presenta_produto(self) -> None:
        _, output = run_calculator("3\n6\n7\n5\n")

        self.assertIn("Resultado (Multiplicação): 42", output)

    def test_divisao_exata_presenta_quociente(self) -> None:
        _, output = run_calculator("4\n8\n2\n5\n")

        self.assertIn("Resultado (Divisão): 4", output)

    def test_divisao_nao_exata_usa_precisao_limitada(self) -> None:
        _, output = run_calculator("4\n1\n3\n5\n")

        self.assertIn("Resultado (Divisão): 0.333333333333", output)

    def test_aceita_decimais_com_ponto_e_virgula(self) -> None:
        _, output = run_calculator("1\n0.5\n0,25\n5\n")

        self.assertIn("Resultado (Adição): 0.75", output)

    def test_aceita_operandos_negativos(self) -> None:
        _, output = run_calculator("2\n-3\n1\n5\n")

        self.assertIn("Resultado (Subtração): -4", output)


class ErrorHandlingTest(unittest.TestCase):
    def test_divisao_por_zero_avisa_e_mantem_aplicacao_ativa(self) -> None:
        status, output = run_calculator("4\n10\n0\n5\n")

        self.assertEqual(status, 0)
        self.assertIn(calculator.MESSAGE_DIVISION_BY_ZERO, output)
        self.assertNotIn("Resultado (Divisão)", output)
        # Continua ativa: aceita a opção de saída depois do erro.
        self.assertEqual(output.count(calculator.PROMPT_CHOICE), 2)
        self.assertIn(calculator.MESSAGE_FAREWELL, output)

    def test_operando_nao_numerico_pede_nova_introducao(self) -> None:
        status, output = run_calculator("1\nabc\n2\n3\n5\n")

        self.assertEqual(status, 0)
        self.assertIn("não é um número", output)
        self.assertIn("Resultado (Adição): 5", output)
        self.assertIn(calculator.MESSAGE_FAREWELL, output)

    def test_opcao_invalida_avisa_e_reapresenta_menu(self) -> None:
        status, output = run_calculator("9\n5\n")

        self.assertEqual(status, 0)
        self.assertIn("Opção inválida", output)
        # Menu inicial + menu reapresentado depois da opção inválida.
        self.assertEqual(output.count(calculator.MENU_TITLE), 2)
        self.assertIn(calculator.MESSAGE_FAREWELL, output)

    def test_entrada_terminada_encerra_sem_erro(self) -> None:
        status, output = run_calculator("1\n4\n")

        self.assertEqual(status, 0)
        self.assertIn(calculator.MESSAGE_EOF, output)


class HelperTest(unittest.TestCase):
    def test_parse_operand_rejeita_texto(self) -> None:
        with self.assertRaises(ValueError):
            calculator.parse_operand("dois")

    def test_parse_operand_rejeita_vazio(self) -> None:
        with self.assertRaises(ValueError):
            calculator.parse_operand("   ")

    def test_divide_rejeita_divisor_zero(self) -> None:
        with self.assertRaises(ValueError):
            calculator.divide(Decimal(1), Decimal(0))

    def test_format_number_remove_zeros_desnecessarios(self) -> None:
        self.assertEqual(calculator.format_number(Decimal("2.500")), "2.5")
        self.assertEqual(calculator.format_number(Decimal("10")), "10")
        self.assertEqual(calculator.format_number(Decimal("-0")), "0")


if __name__ == "__main__":
    unittest.main()
