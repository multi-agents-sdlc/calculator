"""Testes de integração da consola: menu, operações e tratamento de erros.

A consola é exercitada através de leitores/escritores injetados, sem
depender de ``stdin``/``stdout`` reais, cobrindo os critérios de aceitação.
"""

import unittest

from calculator.menu import CalculatorConsole, main


def make_reader(lines):
    """Cria um leitor que devolve ``lines`` e depois simula fim de entrada."""
    pending = list(lines)
    prompts = []

    def read(prompt):
        prompts.append(prompt)
        if not pending:
            raise EOFError
        return pending.pop(0)

    read.prompts = prompts
    return read


class ConsoleTestCase(unittest.TestCase):
    def run_console(self, lines):
        output = []
        reader = make_reader(lines)
        console = CalculatorConsole(read_line=reader, write=output.append)
        exit_code = console.run()
        return exit_code, output, reader.prompts

    def text(self, output):
        return "\n".join(output)

    def menu_count(self, output):
        return sum(1 for line in output if line == CalculatorConsole.MENU_HEADER)

    def result_lines(self, output):
        return [line for line in output if " = " in line]


class MenuPresentationTest(ConsoleTestCase):
    def test_menu_lists_all_options_and_exit(self):
        _, output, _ = self.run_console([])

        text = self.text(output)
        for label in ("Adição", "Subtração", "Multiplicação", "Divisão", "Sair"):
            self.assertIn(label, text)
        self.assertIn("1 - Adição", output)
        self.assertIn("5 - Sair", output)

    def test_operations_return_to_menu(self):
        _, output, _ = self.run_console(["1", "2", "3", "5"])
        self.assertEqual(self.menu_count(output), 2)


class HappyPathTest(ConsoleTestCase):
    def test_addition(self):
        exit_code, output, _ = self.run_console(["1", "2", "3", "5"])
        self.assertEqual(exit_code, 0)
        self.assertEqual(self.result_lines(output), ["2 + 3 = 5"])

    def test_subtraction(self):
        _, output, _ = self.run_console(["2", "9", "4", "5"])
        self.assertEqual(self.result_lines(output), ["9 - 4 = 5"])

    def test_multiplication(self):
        _, output, _ = self.run_console(["3", "6", "7", "5"])
        self.assertEqual(self.result_lines(output), ["6 * 7 = 42"])

    def test_division(self):
        _, output, _ = self.run_console(["4", "7", "2", "5"])
        self.assertEqual(self.result_lines(output), ["7 / 2 = 3.5"])

    def test_decimal_operands_with_comma(self):
        _, output, _ = self.run_console(["1", "1,5", "2,25", "5"])
        self.assertEqual(self.result_lines(output), ["1.5 + 2.25 = 3.75"])

    def test_multiple_operations_in_single_session(self):
        _, output, _ = self.run_console(
            ["1", "1", "1", "3", "2", "2", "4", "8", "2", "5"]
        )
        self.assertEqual(self.result_lines(output), ["1 + 1 = 2", "2 * 2 = 4", "8 / 2 = 4"])


class DivisionByZeroTest(ConsoleTestCase):
    def test_shows_clear_error_and_stays_alive(self):
        exit_code, output, _ = self.run_console(["4", "10", "0", "5"])

        self.assertEqual(exit_code, 0)
        text = self.text(output).lower()
        self.assertIn("dividir por zero", text)
        self.assertIn("divisor", text)
        # Nenhum resultado inválido foi apresentado.
        self.assertEqual(self.result_lines(output), [])
        # A aplicação regressou ao menu e continuou ativa.
        self.assertEqual(self.menu_count(output), 2)

    def test_recovers_and_can_divide_again(self):
        _, output, _ = self.run_console(["4", "10", "0", "4", "10", "2", "5"])
        self.assertEqual(self.result_lines(output), ["10 / 2 = 5"])


class InvalidOperandTest(ConsoleTestCase):
    def test_rejects_non_numeric_operand_and_reasks(self):
        exit_code, output, prompts = self.run_console(["1", "abc", "2", "3", "5"])

        self.assertEqual(exit_code, 0)
        self.assertTrue(any(line.startswith("Erro: ") for line in output))
        self.assertIn("número", self.text(output))
        self.assertEqual(self.result_lines(output), ["2 + 3 = 5"])
        # O primeiro operando foi pedido duas vezes (entrada rejeitada).
        self.assertEqual(prompts.count("Introduza o primeiro número: "), 2)

    def test_rejects_empty_operand_and_reasks(self):
        _, output, prompts = self.run_console(["2", "   ", "5", "1", "5"])
        self.assertIn("Nenhum valor", self.text(output))
        self.assertEqual(self.result_lines(output), ["5 - 1 = 4"])
        self.assertEqual(prompts.count("Introduza o primeiro número: "), 2)

    def test_rejects_non_finite_operand(self):
        _, output, _ = self.run_console(["3", "nan", "2", "5"])
        self.assertIn("não é um número finito", self.text(output))
        self.assertEqual(self.result_lines(output), ["2 * 5 = 10"])


class InvalidOptionTest(ConsoleTestCase):
    def test_invalid_option_informs_and_reshows_menu(self):
        exit_code, output, _ = self.run_console(["9", "5"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Opção inválida", self.text(output))
        self.assertIn("1 a 5", self.text(output))
        self.assertEqual(self.menu_count(output), 2)
        self.assertEqual(self.result_lines(output), [])

    def test_non_numeric_option_is_rejected(self):
        _, output, _ = self.run_console(["abc", "1", "2", "2", "5"])
        self.assertIn("Opção inválida", self.text(output))
        self.assertEqual(self.result_lines(output), ["2 + 2 = 4"])


class ExitTest(ConsoleTestCase):
    def test_exit_terminates_without_pending_operations(self):
        exit_code, output, _ = self.run_console(["5"])

        self.assertEqual(exit_code, 0)
        self.assertIn(CalculatorConsole.EXIT_MESSAGE, output)
        self.assertEqual(self.result_lines(output), [])
        self.assertEqual(self.menu_count(output), 1)

    def test_end_of_input_terminates_gracefully(self):
        exit_code, output, _ = self.run_console([])

        self.assertEqual(exit_code, 0)
        self.assertIn(CalculatorConsole.END_OF_INPUT_MESSAGE, output)


class MainEntryPointTest(unittest.TestCase):
    def test_main_uses_injected_io(self):
        output = []
        exit_code = main(read_line=make_reader(["1", "20", "22", "5"]), write=output.append)
        self.assertEqual(exit_code, 0)
        self.assertIn("20 + 22 = 42", output)


if __name__ == "__main__":
    unittest.main()
