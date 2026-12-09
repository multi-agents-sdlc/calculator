"""Testes do menu de consola (fluxo completo dos critérios de aceitação)."""

import unittest

from calculator.cli import CalculatorCLI


class FakeInput:
    """Substitui ``input``: devolve as linhas dadas e depois levanta EOFError."""

    def __init__(self, values):
        self._values = list(values)
        self.prompts = []

    def __call__(self, prompt=""):
        self.prompts.append(prompt)
        if not self._values:
            raise EOFError
        return self._values.pop(0)


class CLITestCase(unittest.TestCase):
    def run_cli(self, inputs):
        output = []
        reader = FakeInput(inputs)
        cli = CalculatorCLI(input_fn=reader, output_fn=output.append)
        exit_code = cli.run()
        return exit_code, "\n".join(output), reader

    def assert_menu_shown(self, output):
        self.assertIn("Adição", output)
        self.assertIn("Subtração", output)
        self.assertIn("Multiplicação", output)
        self.assertIn("Divisão", output)
        self.assertIn("Sair", output)


class MenuTest(CLITestCase):
    def test_menu_lists_all_options_on_startup(self):
        exit_code, output, _ = self.run_cli([])
        self.assertEqual(exit_code, 0)
        self.assert_menu_shown(output)

    def test_exit_option_terminates_without_error(self):
        exit_code, output, _ = self.run_cli(["5"])
        self.assertEqual(exit_code, 0)
        self.assertIn("Até breve", output)

    def test_exit_accepts_word(self):
        exit_code, _, _ = self.run_cli(["sair"])
        self.assertEqual(exit_code, 0)

    def test_eof_terminates_gracefully(self):
        exit_code, _, _ = self.run_cli([])
        self.assertEqual(exit_code, 0)


class OperationFlowTest(CLITestCase):
    def test_addition_presents_sum_and_returns_to_menu(self):
        exit_code, output, _ = self.run_cli(["1", "2", "3", "5"])
        self.assertEqual(exit_code, 0)
        self.assertIn("Resultado: 2 + 3 = 5", output)
        # menu inicial + menu após a operação
        self.assertEqual(output.count("Escolha uma operação:"), 2)

    def test_subtraction_presents_difference(self):
        _, output, _ = self.run_cli(["2", "2", "3", "5"])
        self.assertIn("Resultado: 2 - 3 = -1", output)

    def test_multiplication_presents_product(self):
        _, output, _ = self.run_cli(["3", "4", "2,5", "5"])
        self.assertIn("Resultado: 4 * 2.5 = 10", output)

    def test_division_presents_quotient(self):
        _, output, _ = self.run_cli(["4", "7", "2", "5"])
        self.assertIn("Resultado: 7 / 2 = 3.5", output)

    def test_symbol_can_be_used_instead_of_menu_number(self):
        _, output, _ = self.run_cli(["+", "1", "1", "5"])
        self.assertIn("Resultado: 1 + 1 = 2", output)


class ErrorHandlingTest(CLITestCase):
    def test_division_by_zero_shows_error_and_keeps_running(self):
        exit_code, output, _ = self.run_cli(["4", "8", "0", "1", "1", "1", "5"])
        self.assertEqual(exit_code, 0)
        self.assertIn("dividir por zero", output)
        self.assertNotIn("Resultado: 8 / 0", output)
        # a aplicação permanece ativa: a operação seguinte é calculada
        self.assertIn("Resultado: 1 + 1 = 2", output)

    def test_non_numeric_operand_is_rejected_and_reasked(self):
        _, output, reader = self.run_cli(["1", "abc", "2", "3", "5"])
        self.assertIn("'abc' não é um número válido", output)
        self.assertIn("Resultado: 2 + 3 = 5", output)
        # o primeiro operando voltou a ser pedido
        self.assertEqual(
            reader.prompts.count("Introduza o primeiro operando: "), 2
        )

    def test_empty_operand_is_rejected(self):
        _, output, _ = self.run_cli(["1", "  ", "2", "3", "5"])
        self.assertIn("não pode estar vazio", output)
        self.assertIn("Resultado: 2 + 3 = 5", output)

    def test_invalid_option_informs_and_shows_menu_again(self):
        _, output, _ = self.run_cli(["9", "%", "5"])
        self.assertEqual(output.count("Opção inválida"), 2)
        # menu inicial + menu após cada opção inválida
        self.assertEqual(output.count("Escolha uma operação:"), 3)

    def test_invalid_option_does_not_ask_for_operands(self):
        _, _, reader = self.run_cli(["9", "5"])
        self.assertFalse(
            any("operando" in prompt for prompt in reader.prompts),
            msg=f"pediu operandos para opção inválida: {reader.prompts}",
        )

    def test_eof_during_operand_exits_without_error(self):
        exit_code, _, _ = self.run_cli(["1", "2"])
        self.assertEqual(exit_code, 0)


if __name__ == "__main__":
    unittest.main()
