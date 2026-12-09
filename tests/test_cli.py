"""Testes do ciclo de interação da calculadora de consola.

A aplicação é exercitada através do seu contrato observável: sequência de
inputs do utilizador e mensagens escritas na consola.
"""

from __future__ import annotations

import pytest

from calculator.cli import ConsoleCalculator, render_menu
from calculator.operations import EXIT_KEY


class StubConsole:
    """Duplo de teste determinístico para ``input``/``print``."""

    def __init__(self, answers: list[str]) -> None:
        self._answers = list(answers)
        self.prompts: list[str] = []
        self.messages: list[str] = []

    def input(self, prompt: str = "") -> str:
        self.prompts.append(prompt)
        if not self._answers:
            raise EOFError
        return self._answers.pop(0)

    def output(self, message: str = "") -> None:
        self.messages.append(message)

    @property
    def transcript(self) -> str:
        return "\n".join(self.messages)


def run_calculator(answers: list[str]) -> tuple[int, StubConsole]:
    console = StubConsole(answers)
    exit_code = ConsoleCalculator(input_fn=console.input, output_fn=console.output).run()
    return exit_code, console


def test_menu_lists_all_operations_and_exit():
    menu = render_menu()

    for fragment in ("Adição", "Subtração", "Multiplicação", "Divisão", "Sair"):
        assert fragment in menu
    for key in ("1", "2", "3", "4", EXIT_KEY):
        assert f"{key})" in menu


def test_application_presents_menu_on_startup():
    exit_code, console = run_calculator([EXIT_KEY])

    assert exit_code == 0
    assert "Adição" in console.transcript


@pytest.mark.parametrize(
    ("choice", "left", "right", "expected_line"),
    [
        ("1", "2", "3", "2 + 3 = 5"),
        ("2", "9", "4", "9 - 4 = 5"),
        ("3", "6", "7", "6 * 7 = 42"),
        ("4", "9", "2", "9 / 2 = 4.5"),
        ("4", "1", "4", "1 / 4 = 0.25"),
    ],
)
def test_selected_operation_requests_two_operands_and_prints_result(
    choice, left, right, expected_line
):
    exit_code, console = run_calculator([choice, left, right, EXIT_KEY])

    assert exit_code == 0
    assert "primeiro operando" in console.prompts[1]
    assert "segundo operando" in console.prompts[2]
    assert expected_line in console.transcript


def test_division_by_zero_reports_error_and_keeps_application_available():
    exit_code, console = run_calculator(["4", "1", "0", "1", "2", "3", EXIT_KEY])

    assert exit_code == 0
    assert "dividir por zero" in console.transcript.lower()
    # A aplicação continua a funcionar depois do erro.
    assert "2 + 3 = 5" in console.transcript


def test_invalid_menu_option_reports_error_without_exiting():
    exit_code, console = run_calculator(["9", EXIT_KEY])

    assert exit_code == 0
    assert "Opção inválida" in console.transcript
    assert "Sair" in console.transcript


def test_invalid_operand_reports_error_without_exiting():
    exit_code, console = run_calculator(["1", "abc", "1", "3", "4", EXIT_KEY])

    assert exit_code == 0
    assert "Valor inválido" in console.transcript
    assert "3 + 4 = 7" in console.transcript


def test_empty_operand_is_rejected():
    exit_code, console = run_calculator(["2", "", "2", "2", "2", EXIT_KEY])

    assert exit_code == 0
    assert "Valor inválido" in console.transcript
    assert "2 - 2 = 0" in console.transcript


def test_exit_option_terminates_application_cleanly():
    exit_code, console = run_calculator([EXIT_KEY])

    assert exit_code == 0
    assert "encerrada" in console.transcript.lower()


def test_end_of_input_terminates_application_cleanly():
    exit_code, console = run_calculator([])

    assert exit_code == 0
    assert "encerrada" in console.transcript.lower()


def test_end_of_input_between_operands_does_not_crash():
    exit_code, console = run_calculator(["1", "2"])

    assert exit_code == 0
    assert "encerrada" in console.transcript.lower()


def test_operation_can_be_repeated_until_exit():
    exit_code, console = run_calculator(["1", "1", "1", "3", "2", "2", EXIT_KEY])

    assert exit_code == 0
    assert "1 + 1 = 2" in console.transcript
    assert "2 * 2 = 4" in console.transcript
