"""Ponto de entrada da calculadora de consola.

Uso:
    python main.py

O módulo não executa qualquer interação no import: todo o trabalho acontece
dentro de ``main()``, chamada apenas quando o ficheiro é executado como script.
"""

from __future__ import annotations

import math
import sys
from typing import Callable, Mapping

from calculator.errors import DivisionByZeroError, ValidationError
from calculator.operations import add, divide, multiply, subtract
from calculator.validation import parse_menu_option, parse_number

Operation = Callable[[float, float], float]
InputFn = Callable[[str], str]
OutputFn = Callable[[str], None]

# Rótulo e operação associados a cada opção do menu (a ordem é a de apresentação).
OPERATIONS: Mapping[str, tuple[str, Operation]] = {
    "1": ("Adição", add),
    "2": ("Subtração", subtract),
    "3": ("Multiplicação", multiply),
    "4": ("Divisão", divide),
}

EXIT_OPTION = "0"
EXIT_LABEL = "Sair"

MENU_OPTIONS: tuple[tuple[str, str], ...] = tuple(
    (option, label) for option, (label, _operation) in OPERATIONS.items()
) + ((EXIT_OPTION, EXIT_LABEL),)

TITLE = "Calculadora de consola"


def build_menu() -> str:
    """Devolve o texto do menu principal, pronto a imprimir."""
    lines = [f"=== {TITLE} ==="]
    lines.extend(f"{option} - {label}" for option, label in MENU_OPTIONS)
    return "\n".join(lines)


def format_result(value: float) -> str:
    """Formata o resultado sem casas decimais inúteis (``5.0`` -> ``5``)."""
    number = float(value)
    if not math.isfinite(number):
        return str(number)

    rounded = round(number, 10)
    if rounded.is_integer():
        return str(int(rounded))
    return repr(rounded)


def prompt_menu_option(input_fn: InputFn, output_fn: OutputFn) -> str:
    """Pede a opção do menu até obter um valor válido."""
    allowed = {option for option, _label in MENU_OPTIONS}
    while True:
        try:
            return parse_menu_option(input_fn("Opção: "), allowed)
        except ValidationError as error:
            output_fn(f"Erro: {error}")


def prompt_number(label: str, input_fn: InputFn, output_fn: OutputFn) -> float:
    """Pede um operando até obter um número válido."""
    while True:
        try:
            return parse_number(input_fn(label))
        except ValidationError as error:
            output_fn(f"Erro: {error}")


def run_operation(
    label: str,
    operation: Operation,
    input_fn: InputFn,
    output_fn: OutputFn,
) -> None:
    """Lê dois operandos, aplica a operação e apresenta o resultado ou o erro."""
    left = prompt_number("Primeiro número: ", input_fn, output_fn)
    right = prompt_number("Segundo número: ", input_fn, output_fn)

    try:
        result = operation(left, right)
    except DivisionByZeroError as error:
        output_fn(f"Erro: {error}.")
        return

    output_fn(f"Resultado ({label}): {format_result(result)}")


def main(input_fn: InputFn = input, output_fn: OutputFn = print) -> int:
    """Corre o loop do menu principal e devolve o código de saída."""
    output_fn(build_menu())

    while True:
        try:
            option = prompt_menu_option(input_fn, output_fn)
            if option == EXIT_OPTION:
                output_fn("A encerrar a calculadora.")
                return 0

            label, operation = OPERATIONS[option]
            run_operation(label, operation, input_fn, output_fn)
        except (EOFError, KeyboardInterrupt):
            output_fn("")
            output_fn("Entrada terminada. A encerrar a calculadora.")
            return 0

        output_fn("")
        output_fn(build_menu())


if __name__ == "__main__":
    sys.exit(main())
