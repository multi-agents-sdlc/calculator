"""Contrato de interação da calculadora de consola.

A aplicação lê, por esta ordem, o primeiro operando, o operador e o segundo
operando, e apresenta o resultado na consola. Os operadores suportados são
``+``, ``-``, ``*`` e ``/``. O contrato observável está documentado no README.
"""

from __future__ import annotations

import math
import sys
from typing import Callable, Optional

from calculator.operations import SUPPORTED_OPERATORS, CalculatorError, calculate

OPERAND_PROMPT = "Primeiro operando"
OPERATOR_PROMPT = "Operador (+, -, *, /)"
SECOND_OPERAND_PROMPT = "Segundo operando"

RESULT_TEMPLATE = "Resultado: {result}"
ERROR_TEMPLATE = "Erro: {message}"

EXIT_SUCCESS = 0
EXIT_INVALID_INPUT = 1
EXIT_INTERRUPTED = 130


class ConsoleInputError(CalculatorError):
    """Entrada do utilizador inválida (operando ou operador)."""


def parse_operand(raw: str, label: str = "operando") -> float:
    """Converte a entrada do utilizador num número finito."""
    text = raw.strip()
    if not text:
        raise ConsoleInputError(f"{label}: entrada em falta; introduza um número.")

    try:
        value = float(text)
    except ValueError:
        raise ConsoleInputError(
            f"{label}: entrada inválida {text!r}; introduza um número."
        ) from None

    if not math.isfinite(value):
        raise ConsoleInputError(
            f"{label}: entrada inválida {text!r}; introduza um número finito."
        )
    return value


def parse_operator(raw: str) -> str:
    """Valida o operador recebido contra os operadores suportados."""
    text = raw.strip()
    supported = ", ".join(SUPPORTED_OPERATORS)

    if not text:
        raise ConsoleInputError(
            f"operador em falta; operadores suportados: {supported}"
        )
    if text not in SUPPORTED_OPERATORS:
        raise ConsoleInputError(
            f"operador {text!r} não suportado; operadores suportados: {supported}"
        )
    return text


def format_result(result: float) -> str:
    """Formata o resultado sem ``.0`` desnecessário nem ruído de vírgula flutuante."""
    if math.isfinite(result) and float(result).is_integer():
        return str(int(result))
    return f"{result:.12g}"


def run_once(
    read_input: Optional[Callable[[str], str]] = None,
    write_output: Optional[Callable[[str], None]] = None,
    write_error: Optional[Callable[[str], None]] = None,
) -> int:
    """Executa uma operação completa e devolve o código de saída do processo."""
    input_fn = input if read_input is None else read_input
    output_fn = print if write_output is None else write_output
    error_fn = _write_to_stderr if write_error is None else write_error

    try:
        left = parse_operand(input_fn(f"{OPERAND_PROMPT}: "), OPERAND_PROMPT)
        operator = parse_operator(input_fn(f"{OPERATOR_PROMPT}: "))
        right = parse_operand(input_fn(f"{SECOND_OPERAND_PROMPT}: "), SECOND_OPERAND_PROMPT)
        result = calculate(operator, left, right)
    except EOFError:
        error_fn(ERROR_TEMPLATE.format(message="entrada terminada antes de concluir a operação."))
        return EXIT_INVALID_INPUT
    except CalculatorError as error:
        error_fn(ERROR_TEMPLATE.format(message=error))
        return EXIT_INVALID_INPUT

    output_fn(RESULT_TEMPLATE.format(result=format_result(result)))
    return EXIT_SUCCESS


def main() -> int:
    """Ponto de entrada da aplicação de consola."""
    try:
        return run_once()
    except KeyboardInterrupt:
        _write_to_stderr("Operação cancelada pelo utilizador.")
        return EXIT_INTERRUPTED


def _write_to_stderr(message: str) -> None:
    print(message, file=sys.stderr)
