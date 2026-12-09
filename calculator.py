#!/usr/bin/env python3
"""Calculadora de consola com menu interativo.

Execução::

    python3 calculator.py

Operações disponíveis: adição, subtração, multiplicação, divisão e saída.

O módulo separa as regras puras (``add``, ``subtract``, ``multiply``,
``divide``, ``parse_number``, ``format_result``) do ciclo interativo
(``run``). O ciclo recebe as funções de entrada/saída por parâmetro para que
possa ser validado com testes determinísticos, sem depender do terminal.
"""

from __future__ import annotations

import math
import sys
from typing import Callable, Mapping

InputFn = Callable[[str], str]
OutputFn = Callable[[str], None]

ADD_OPTION = "1"
SUBTRACT_OPTION = "2"
MULTIPLY_OPTION = "3"
DIVIDE_OPTION = "4"
EXIT_OPTION = "0"

MENU = """
==============================
         CALCULADORA
==============================
  1 - Adição
  2 - Subtração
  3 - Multiplicação
  4 - Divisão
  0 - Sair""".strip("\n")

PROMPT_OPTION = "Escolha uma opção: "
PROMPT_FIRST_OPERAND = "Primeiro número: "
PROMPT_SECOND_OPERAND = "Segundo número: "

INVALID_OPTION_ERROR = (
    "Opção inválida. Escolha 1 (adição), 2 (subtração), 3 (multiplicação), "
    "4 (divisão) ou 0 (sair)."
)
INVALID_NUMBER_ERROR = (
    "Número inválido. Introduza um valor numérico, por exemplo 12 ou 4,5."
)
DIVISION_BY_ZERO_ERROR = (
    "Erro: não é possível dividir por zero. Escolha outra operação."
)
FAREWELL_MESSAGE = "Até à próxima!"


class DivisionByZeroError(ArithmeticError):
    """Lançado quando o divisor de uma divisão é zero."""


def add(first: float, second: float) -> float:
    """Devolve a soma de ``first`` e ``second``."""
    return first + second


def subtract(first: float, second: float) -> float:
    """Devolve a diferença entre ``first`` e ``second``."""
    return first - second


def multiply(first: float, second: float) -> float:
    """Devolve o produto de ``first`` por ``second``."""
    return first * second


def divide(first: float, second: float) -> float:
    """Devolve o quociente de ``first`` por ``second``.

    Levanta ``DivisionByZeroError`` quando ``second`` é zero, para que o ciclo
    interativo possa mostrar um erro claro sem terminar a aplicação.
    """
    if second == 0:
        raise DivisionByZeroError("não é possível dividir por zero")
    return first / second


OPERATIONS: Mapping[str, tuple[str, Callable[[float, float], float]]] = {
    ADD_OPTION: ("adição", add),
    SUBTRACT_OPTION: ("subtração", subtract),
    MULTIPLY_OPTION: ("multiplicação", multiply),
    DIVIDE_OPTION: ("divisão", divide),
}


def parse_number(raw: str) -> float:
    """Converte a entrada do utilizador num número finito.

    Aceita ponto ou vírgula como separador decimal (``2.5`` e ``2,5`` são
    equivalentes). Levanta ``ValueError`` para entradas vazias, não numéricas
    ou não finitas (``inf``/``nan``).
    """
    text = raw.strip().replace(",", ".")
    if not text:
        raise ValueError("valor vazio")
    try:
        value = float(text)
    except ValueError as exc:
        raise ValueError(f"valor não numérico: {raw!r}") from exc
    if not math.isfinite(value):
        raise ValueError(f"valor não finito: {raw!r}")
    return value


def format_result(value: float) -> str:
    """Formata o resultado sem ruído de vírgula flutuante.

    ``0.1 + 0.2`` é apresentado como ``0.3`` e resultados inteiros aparecem
    sem sufixo ``.0`` (``6.0`` -> ``6``).
    """
    number = float(value)
    if number.is_integer():
        return str(int(number))
    return f"{number:.10g}"


def _read_line(input_fn: InputFn, prompt: str) -> str:
    """Lê uma linha, convertendo o fim de input (EOF) em ``EOFError``."""
    raw = input_fn(prompt)
    if raw is None:
        raise EOFError("input terminado")
    return raw


def _read_operand(input_fn: InputFn, error_fn: OutputFn, prompt: str) -> float | None:
    """Lê um operando; devolve ``None`` (após avisar) quando a entrada é inválida."""
    raw = _read_line(input_fn, prompt)
    try:
        return parse_number(raw)
    except ValueError:
        error_fn(INVALID_NUMBER_ERROR)
        return None


def _calculate(
    operation: Callable[[float, float], float], first: float, second: float
) -> float | None:
    """Aplica a operação, devolvendo ``None`` quando o divisor é zero."""
    try:
        return operation(first, second)
    except DivisionByZeroError:
        return None


def run(
    input_fn: InputFn = input,
    output_fn: OutputFn = print,
    error_fn: OutputFn | None = None,
) -> int:
    """Corre o ciclo interativo da calculadora e devolve o código de saída.

    A aplicação continua disponível depois de uma opção inválida, de um
    operando inválido ou de uma divisão por zero. Só a opção ``0`` (ou o fim do
    input) encerra o ciclo, sempre com código de saída ``0``.
    """
    errors = output_fn if error_fn is None else error_fn
    output_fn(MENU)

    while True:
        try:
            option = _read_line(input_fn, PROMPT_OPTION).strip()
        except EOFError:
            output_fn(FAREWELL_MESSAGE)
            return 0

        if option == EXIT_OPTION:
            output_fn(FAREWELL_MESSAGE)
            return 0

        if option not in OPERATIONS:
            errors(INVALID_OPTION_ERROR)
            continue

        label, operation = OPERATIONS[option]
        try:
            first = _read_operand(input_fn, errors, PROMPT_FIRST_OPERAND)
            if first is None:
                continue
            second = _read_operand(input_fn, errors, PROMPT_SECOND_OPERAND)
            if second is None:
                continue
        except EOFError:
            output_fn(FAREWELL_MESSAGE)
            return 0

        result = _calculate(operation, first, second)
        if result is None:
            errors(DIVISION_BY_ZERO_ERROR)
            continue

        output_fn(f"Resultado da {label}: {format_result(result)}")


def main(argv: list[str] | None = None) -> int:
    """Ponto de entrada da aplicação de consola."""
    del argv  # a calculadora não usa argumentos de linha de comando
    try:
        return run()
    except KeyboardInterrupt:
        print(FAREWELL_MESSAGE)
        return 0


if __name__ == "__main__":
    sys.exit(main())
