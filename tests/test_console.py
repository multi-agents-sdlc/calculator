"""Testes do menu e do ciclo de execução da calculadora de consola.

As sessões são simuladas com um leitor/escritor falsos, pelo que os testes
são determinísticos e não tocam em `sys.stdin`/`sys.stdout`.
"""

from __future__ import annotations

import pytest

from calculator.console import (
    CalculatorConsole,
    Operation,
    PROMPT_CHOICE,
    PROMPT_FIRST_OPERAND,
    PROMPT_SECOND_OPERAND,
)


class FakeSession:
    """Substitui `input`/`print` por uma sequência determinística."""

    def __init__(self, answers=()) -> None:
        self._answers = list(answers)
        self.prompts = []
        self.output = []

    def read_line(self, prompt: str = "") -> str:
        self.prompts.append(prompt)
        if not self._answers:
            raise EOFError
        return self._answers.pop(0)

    def write_line(self, line: str) -> None:
        self.output.append(line)

    @property
    def text(self) -> str:
        return "\n".join(self.output)


def run_session(answers):
    session = FakeSession(answers)
    exit_code = CalculatorConsole(
        read_line=session.read_line,
        write_line=session.write_line,
    ).run()
    return session, exit_code


def test_menu_lists_all_operations_and_exit_option():
    session, exit_code = run_session(["5"])

    assert exit_code == 0
    text = session.text
    for expected in ("Adição", "Subtração", "Multiplicação", "Divisão", "Sair"):
        assert expected in text
    # O menu é apresentado antes de pedir a escolha.
    assert session.prompts[0] == PROMPT_CHOICE


@pytest.mark.parametrize(
    ("answers", "expected_result"),
    [
        (["1", "2", "3"], "2 + 3 = 5"),
        (["2", "10", "4"], "10 - 4 = 6"),
        (["3", "6", "7"], "6 × 7 = 42"),
        (["4", "9", "3"], "9 ÷ 3 = 3"),
    ],
)
def test_valid_operation_prints_result_and_returns_to_menu(answers, expected_result):
    session, exit_code = run_session([*answers, "5"])

    assert exit_code == 0
    assert expected_result in session.text
    # Regressa ao menu: apresentado no arranque e novamente após o resultado.
    assert session.text.count("Calculadora") >= 2
    assert session.prompts.count(PROMPT_FIRST_OPERAND) == 1
    assert session.prompts.count(PROMPT_SECOND_OPERAND) == 1


def test_multiple_operations_run_until_user_exits():
    session, exit_code = run_session(
        ["1", "1", "1", "2", "5", "5", "3", "4", "5", "5"]
    )

    assert exit_code == 0
    assert "1 + 1 = 2" in session.text
    assert "5 - 5 = 0" in session.text
    assert "4 × 5 = 20" in session.text
    # O menu é reapresentado entre operações, até à escolha de saída.
    assert session.prompts.count(PROMPT_CHOICE) == 4


def test_division_by_zero_shows_clear_error_and_keeps_running():
    session, exit_code = run_session(["4", "8", "0", "1", "2", "2", "5"])

    assert exit_code == 0
    assert "não é possível dividir por zero" in session.text
    assert "8 ÷ 0 =" not in session.text
    # A aplicação permanece ativa e aceita a operação seguinte.
    assert "2 + 2 = 4" in session.text


def test_non_numeric_operand_is_rejected_and_requested_again():
    session, exit_code = run_session(["1", "abc", "2", "3", "5"])

    assert exit_code == 0
    assert "não é um número válido" in session.text
    assert "2 + 3 = 5" in session.text
    assert session.prompts.count(PROMPT_FIRST_OPERAND) == 2


def test_non_numeric_second_operand_is_rejected_and_requested_again():
    session, exit_code = run_session(["3", "4", "x", "2.5", "5"])

    assert exit_code == 0
    assert "não é um número válido" in session.text
    assert "4 × 2.5 = 10" in session.text
    assert session.prompts.count(PROMPT_SECOND_OPERAND) == 2


def test_invalid_option_shows_error_and_menu_again():
    session, exit_code = run_session(["9", "5"])

    assert exit_code == 0
    assert "Opção inválida" in session.text
    # Menu repetido após a escolha inválida.
    assert session.text.count("Calculadora") == 2


def test_empty_choice_is_treated_as_invalid_option():
    session, exit_code = run_session(["  ", "5"])

    assert exit_code == 0
    assert "Opção inválida" in session.text


def test_exit_option_terminates_without_pending_operation():
    session, exit_code = run_session(["5"])

    assert exit_code == 0
    assert "A sair da calculadora" in session.text
    # Nenhum operando foi pedido antes da saída.
    assert PROMPT_FIRST_OPERAND not in session.prompts


def test_end_of_input_exits_gracefully():
    session, exit_code = run_session([])

    assert exit_code == 0
    assert "A sair da calculadora" in session.text


def test_end_of_input_during_operand_exits_gracefully():
    session, exit_code = run_session(["1", "2"])

    assert exit_code == 0
    assert PROMPT_SECOND_OPERAND in session.prompts


def test_comma_decimal_separator_and_float_noise_are_formatted():
    session_comma, exit_code_comma = run_session(["4", "1,5", "0,5", "5"])
    session_float, exit_code_float = run_session(["1", "0.1", "0.2", "5"])

    assert exit_code_comma == 0
    assert "1.5 ÷ 0.5 = 3" in session_comma.text
    assert exit_code_float == 0
    assert "0.1 + 0.2 = 0.3" in session_float.text


def test_custom_operations_and_exit_key_are_supported():
    def modulo(first, second):
        return first % second

    session = FakeSession(["0", "7", "3", "9"])
    console = CalculatorConsole(
        read_line=session.read_line,
        write_line=session.write_line,
        operations={"0": Operation("0", "Resto", "%", modulo)},
        exit_key="9",
    )

    assert console.run() == 0
    assert "Resto" in session.text
    assert "7 % 3 = 1" in session.text
    assert "A sair da calculadora" in session.text
