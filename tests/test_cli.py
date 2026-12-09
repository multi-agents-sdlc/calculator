"""Testes de integração da aplicação de consola (menu + tratamento de erros).

A aplicação é exercitada de ponta a ponta através de streams em memória: o mesmo
caminho de código que corre na consola, sem tocar em ``sys.stdin``/``stdout``.
"""

from __future__ import annotations

from io import StringIO
from typing import Tuple

import pytest

from calculator.cli import CalculatorApp, main
from calculator.errors import DivisionByZeroError, InvalidOperandError, InvalidOptionError

MENU_TITLE = "===== Calculadora ====="
RESULT_PREFIX = "Resultado: "


def run_app(feed: str) -> Tuple[int, str]:
    """Corre a aplicação com ``feed`` como entrada padrão e devolve (código, saída)."""
    output = StringIO()
    app = CalculatorApp(input_stream=StringIO(feed), output_stream=output)
    exit_code = app.run()
    return exit_code, output.getvalue()


def test_menu_presented_with_all_operations_and_exit():
    exit_code, output = run_app("")

    assert exit_code == 0
    assert MENU_TITLE in output
    for expected in ["Adição", "Subtração", "Multiplicação", "Divisão", "Sair"]:
        assert expected in output
    for key in ["1", "2", "3", "4", "5"]:
        assert f"  {key} - " in output


def test_addition_prints_sum_and_returns_to_menu():
    exit_code, output = run_app("1\n2\n3\n5\n")

    assert exit_code == 0
    assert f"{RESULT_PREFIX}2 + 3 = 5" in output
    assert output.count(MENU_TITLE) == 2  # menu inicial + após a operação


def test_subtraction_prints_difference():
    exit_code, output = run_app("2\n3\n10\n5\n")

    assert exit_code == 0
    assert f"{RESULT_PREFIX}3 - 10 = -7" in output


def test_multiplication_prints_product():
    exit_code, output = run_app("3\n4\n2.5\n5\n")

    assert exit_code == 0
    assert f"{RESULT_PREFIX}4 x 2.5 = 10" in output


def test_division_prints_quotient():
    exit_code, output = run_app("4\n9\n2\n5\n")

    assert exit_code == 0
    assert f"{RESULT_PREFIX}9 / 2 = 4.5" in output


def test_division_by_zero_shows_message_and_keeps_app_alive():
    exit_code, output = run_app("4\n10\n0\n5\n")

    assert exit_code == 0
    assert "Não é possível dividir por zero" in output
    assert "divisor diferente de 0" in output
    assert RESULT_PREFIX not in output  # nenhum resultado inválido é apresentado
    assert MENU_TITLE in output


def test_after_division_by_zero_app_accepts_a_new_operation():
    exit_code, output = run_app("4\n10\n0\n1\n1\n1\n5\n")

    assert exit_code == 0
    assert "Não é possível dividir por zero" in output
    assert f"{RESULT_PREFIX}1 + 1 = 2" in output


def test_invalid_operand_is_rejected_and_reprompted():
    exit_code, output = run_app("1\nabc\n7\n3\n5\n")

    assert exit_code == 0
    assert "Operando inválido" in output
    assert "Tente novamente." in output
    assert f"{RESULT_PREFIX}7 + 3 = 10" in output


def test_second_operand_invalid_is_also_reprompted():
    exit_code, output = run_app("2\n10\ntexto\n4\n5\n")

    assert exit_code == 0
    assert "Operando inválido" in output
    assert f"{RESULT_PREFIX}10 - 4 = 6" in output


def test_invalid_menu_option_informs_and_shows_menu_again():
    exit_code, output = run_app("9\n5\n")

    assert exit_code == 0
    assert "Opção inválida" in output
    assert output.count(MENU_TITLE) == 2
    assert exit_code == 0


def test_empty_menu_choice_is_invalid():
    exit_code, output = run_app("\n5\n")

    assert exit_code == 0
    assert "Opção inválida" in output


def test_exit_without_running_pending_operations():
    exit_code, output = run_app("5\n1\n2\n3\n")

    assert exit_code == 0
    assert "A sair da calculadora" in output
    assert RESULT_PREFIX not in output
    assert "Primeiro número" not in output


def test_end_of_input_exits_cleanly():
    exit_code, output = run_app("")

    assert exit_code == 0
    assert "Entrada terminada" in output


class _InterruptingInput:
    """Stream que simula Ctrl+C na leitura da escolha do menu."""

    def readline(self) -> str:  # noqa: D401 - contrato mínimo de TextIO
        raise KeyboardInterrupt


def test_keyboard_interrupt_exits_cleanly():
    output = StringIO()
    exit_code = CalculatorApp(input_stream=_InterruptingInput(), output_stream=output).run()

    assert exit_code == 130
    assert "Interrompido pelo utilizador" in output.getvalue()


def test_main_uses_injected_streams():
    output = StringIO()
    exit_code = main(input_stream=StringIO("5\n"), output_stream=output)

    assert exit_code == 0
    assert MENU_TITLE in output.getvalue()


@pytest.mark.parametrize(
    "error_class",
    [DivisionByZeroError, InvalidOperandError, InvalidOptionError],
)
def test_predictable_errors_carry_user_facing_messages(error_class):
    message = str(error_class()).lower()
    assert "corrigi" in message or "introduza" in message or "escolha" in message
