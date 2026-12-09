"""Testes da calculadora de consola.

Execução::

    python3 -m unittest discover -s tests -t . -v

Os testes do ciclo interativo usam substituições determinísticas de ``input`` e
``print``, pelo que não dependem do terminal nem de ordem de execução.
"""

import unittest

import calculator


class FakeInput:
    """Substitui ``input()`` devolvendo respostas pré-definidas.

    Quando as respostas acabam, levanta ``EOFError`` — o mesmo comportamento do
    ``input()`` real no fim do stream.
    """

    def __init__(self, answers):
        self._answers = list(answers)
        self.prompts = []

    def __call__(self, prompt=""):
        self.prompts.append(prompt)
        if not self._answers:
            raise EOFError("fim de input")
        return self._answers.pop(0)


class OutputCollector:
    """Substitui ``print``/``stderr.write`` acumulando linhas."""

    def __init__(self):
        self.lines = []

    def __call__(self, message=""):
        self.lines.append(message)

    @property
    def text(self):
        return "\n".join(self.lines)


def run_calculator(answers):
    """Corre a calculadora com respostas fixas.

    Devolve ``(código_de_saída, saída_normal, saída_de_erro)``.
    """
    fake_input = FakeInput(answers)
    output = OutputCollector()
    errors = OutputCollector()
    exit_code = calculator.run(fake_input, output, errors)
    return exit_code, output, errors


class ArithmeticTests(unittest.TestCase):
    """Funções puras: cada operação e a formatação do resultado."""

    def test_add(self):
        self.assertEqual(calculator.add(2, 3), 5)
        self.assertEqual(calculator.add(-2, 2), 0)

    def test_subtract(self):
        self.assertEqual(calculator.subtract(7, 4), 3)
        self.assertEqual(calculator.subtract(4, 7), -3)

    def test_multiply(self):
        self.assertEqual(calculator.multiply(6, 7), 42)
        self.assertEqual(calculator.multiply(-3, 5), -15)

    def test_divide(self):
        self.assertEqual(calculator.divide(10, 4), 2.5)

    def test_divide_by_zero_raises_dedicated_error(self):
        with self.assertRaises(calculator.DivisionByZeroError):
            calculator.divide(5, 0)

    def test_divide_by_zero_including_negative_zero(self):
        with self.assertRaises(calculator.DivisionByZeroError):
            calculator.divide(5, -0.0)

    def test_format_result_hides_floating_point_noise(self):
        self.assertEqual(calculator.format_result(0.1 + 0.2), "0.3")

    def test_format_result_drops_trailing_zero(self):
        self.assertEqual(calculator.format_result(6.0), "6")
        self.assertEqual(calculator.format_result(-0.0), "0")

    def test_format_result_keeps_decimal_part(self):
        self.assertEqual(calculator.format_result(2.5), "2.5")


class ParseNumberTests(unittest.TestCase):
    """Validação da entrada numérica."""

    def test_accepts_integers_and_floats(self):
        self.assertEqual(calculator.parse_number("42"), 42.0)
        self.assertEqual(calculator.parse_number(" 2.5 "), 2.5)

    def test_accepts_comma_as_decimal_separator(self):
        self.assertEqual(calculator.parse_number("2,5"), 2.5)

    def test_accepts_negative_numbers(self):
        self.assertEqual(calculator.parse_number("-3"), -3.0)

    def test_rejects_empty_input(self):
        with self.assertRaises(ValueError):
            calculator.parse_number("   ")

    def test_rejects_text(self):
        with self.assertRaises(ValueError):
            calculator.parse_number("abc")

    def test_rejects_non_finite_values(self):
        for raw in ("inf", "-inf", "nan"):
            with self.subTest(raw=raw):
                with self.assertRaises(ValueError):
                    calculator.parse_number(raw)


class MenuTests(unittest.TestCase):
    """O menu apresentado no arranque."""

    def test_menu_lists_every_operation_and_the_exit_option(self):
        exit_code, output, errors = run_calculator(["0"])

        self.assertEqual(exit_code, 0)
        self.assertEqual(errors.text, "")
        for expected in (
            "1 - Adição",
            "2 - Subtração",
            "3 - Multiplicação",
            "4 - Divisão",
            "0 - Sair",
        ):
            with self.subTest(expected=expected):
                self.assertIn(expected, output.text)


class OperationFlowTests(unittest.TestCase):
    """Jornadas do utilizador: operação, operandos, resultado e saída."""

    def test_addition(self):
        exit_code, output, errors = run_calculator(["1", "2", "3", "0"])

        self.assertEqual(exit_code, 0)
        self.assertEqual(errors.text, "")
        self.assertIn("Resultado da adição: 5", output.text)

    def test_subtraction(self):
        exit_code, output, _ = run_calculator(["2", "7", "4", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Resultado da subtração: 3", output.text)

    def test_multiplication(self):
        exit_code, output, _ = run_calculator(["3", "6", "7", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Resultado da multiplicação: 42", output.text)

    def test_division(self):
        exit_code, output, _ = run_calculator(["4", "10", "4", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Resultado da divisão: 2.5", output.text)

    def test_multiple_operations_in_the_same_session(self):
        exit_code, output, errors = run_calculator(["1", "1", "1", "3", "5", "5", "0"])

        self.assertEqual(exit_code, 0)
        self.assertEqual(errors.text, "")
        self.assertIn("Resultado da adição: 2", output.text)
        self.assertIn("Resultado da multiplicação: 25", output.text)

    def test_decimal_comma_operand(self):
        exit_code, output, _ = run_calculator(["1", "1,5", "2,5", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Resultado da adição: 4", output.text)

    def test_exit_option_terminates_without_error(self):
        exit_code, output, errors = run_calculator(["0"])

        self.assertEqual(exit_code, 0)
        self.assertEqual(errors.text, "")
        self.assertIn(calculator.FAREWELL_MESSAGE, output.text)

    def test_end_of_input_terminates_without_error(self):
        exit_code, output, errors = run_calculator([])

        self.assertEqual(exit_code, 0)
        self.assertEqual(errors.text, "")
        self.assertIn(calculator.FAREWELL_MESSAGE, output.text)

    def test_end_of_input_inside_an_operation_terminates_without_error(self):
        exit_code, output, errors = run_calculator(["1", "4"])

        self.assertEqual(exit_code, 0)
        self.assertEqual(errors.text, "")
        self.assertIn(calculator.FAREWELL_MESSAGE, output.text)


class ErrorHandlingTests(unittest.TestCase):
    """Erros compreensíveis, sem terminar a aplicação."""

    def test_division_by_zero_reports_error_and_keeps_running(self):
        exit_code, output, errors = run_calculator(
            ["4", "5", "0", "1", "1", "1", "0"]
        )

        self.assertEqual(exit_code, 0)
        self.assertIn("dividir por zero", errors.text)
        # A sessão continuou e resolveu a operação seguinte.
        self.assertIn("Resultado da adição: 2", output.text)

    def test_invalid_menu_option_reports_error_and_keeps_running(self):
        exit_code, output, errors = run_calculator(["9", "1", "2", "3", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Opção inválida", errors.text)
        self.assertIn("Resultado da adição: 5", output.text)

    def test_invalid_first_operand_reports_error_and_keeps_running(self):
        exit_code, output, errors = run_calculator(
            ["1", "abc", "1", "2", "3", "0"]
        )

        self.assertEqual(exit_code, 0)
        self.assertIn("Número inválido", errors.text)
        self.assertIn("Resultado da adição: 5", output.text)

    def test_invalid_second_operand_reports_error_and_keeps_running(self):
        exit_code, output, errors = run_calculator(["2", "9", "xyz", "1", "4", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Número inválido", errors.text)
        self.assertIn("Resultado da adição: 4", output.text)

    def test_non_finite_operand_is_rejected(self):
        exit_code, output, errors = run_calculator(["1", "inf", "1", "1", "1", "0"])

        self.assertEqual(exit_code, 0)
        self.assertIn("Número inválido", errors.text)
        self.assertIn("Resultado da adição: 2", output.text)

    def test_prompts_are_meaningful(self):
        fake_input = FakeInput(["0"])
        calculator.run(fake_input, OutputCollector(), OutputCollector())

        self.assertEqual(fake_input.prompts, [calculator.PROMPT_OPTION])


if __name__ == "__main__":
    unittest.main()
