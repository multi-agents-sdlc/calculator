"""Aplicação de consola da calculadora.

Todo o fluxo de entrada e saída é feito nos streams recebidos por
:func:`run`, o que permite testar a interação sem abrir processos externos.
Execução normal: ``python -m calculator``.
"""

from __future__ import annotations

import sys
from typing import Dict, List, NamedTuple, Optional, TextIO

from .operations import (
    DIVISION_BY_ZERO_MESSAGE,
    DivisionByZeroError,
    Number,
    OperationHandler,
    SUPPORTED_OPERATIONS,
)

EXIT_KEY = "5"
EXIT_LABEL = "Sair"

INVALID_OPTION_MESSAGE = (
    f"Opção inválida. Escolha um número entre 1 e {EXIT_KEY}.\n"
)
INVALID_NUMBER_MESSAGE = "Entrada inválida: introduza um número válido.\n"
DIVISION_BY_ZERO_ERROR = f"Erro: {DIVISION_BY_ZERO_MESSAGE}\n"
FAREWELL_MESSAGE = "A sair da calculadora. Até breve!\n"

OPTION_PROMPT = "Opção: "
FIRST_NUMBER_PROMPT = "Primeiro número: "
SECOND_NUMBER_PROMPT = "Segundo número: "


class Operation(NamedTuple):
    """Operação disponível no menu da consola."""

    key: str
    name: str
    symbol: str
    handler: OperationHandler


OPERATIONS: tuple = tuple(
    Operation(key, name, symbol, handler)
    for key, name, symbol, handler in SUPPORTED_OPERATIONS
)

OPERATIONS_BY_KEY: Dict[str, Operation] = {op.key: op for op in OPERATIONS}


def build_menu(operations: tuple = OPERATIONS, exit_key: str = EXIT_KEY) -> str:
    """Devolve o texto do menu com todas as opções disponíveis."""
    lines: List[str] = ["Calculadora"]
    lines.extend(f"{op.key} - {op.name}" for op in operations)
    lines.append(f"{exit_key} - {EXIT_LABEL}")
    return "\n".join(lines) + "\n"


MENU_TEXT = build_menu()


def format_number(value: Number) -> str:
    """Formata um resultado sem decimais desnecessários (``4.0`` -> ``4``)."""
    if isinstance(value, float) and value.is_integer() and abs(value) < 1e16:
        return str(int(value))
    return str(value)


def _read_line(stdin: TextIO, stdout: TextIO, prompt: str) -> Optional[str]:
    """Escreve ``prompt`` e devolve a linha lida, ou ``None`` em EOF."""
    stdout.write(prompt)
    stdout.flush()
    line = stdin.readline()
    if line == "":
        return None
    return line.strip()


def _parse_number(raw: str) -> Optional[Number]:
    """Converte texto em número aceitando vírgula ou ponto decimal."""
    normalized = raw.strip().replace(",", ".")
    if not normalized:
        return None
    try:
        return float(normalized)
    except ValueError:
        return None


def _prompt_number(
    stdin: TextIO, stdout: TextIO, prompt: str
) -> Optional[Number]:
    """Solicita um número, repetindo o pedido enquanto a entrada for inválida.

    Devolve ``None`` se o stream de entrada terminar (EOF).
    """
    while True:
        raw = _read_line(stdin, stdout, prompt)
        if raw is None:
            return None
        number = _parse_number(raw)
        if number is None:
            stdout.write(INVALID_NUMBER_MESSAGE)
            continue
        return number


def _execute(operation: Operation, left: Number, right: Number, stdout: TextIO) -> None:
    """Calcula e mostra o resultado, tratando de forma controlada a divisão por zero."""
    try:
        result = operation.handler(left, right)
    except DivisionByZeroError:
        stdout.write(DIVISION_BY_ZERO_ERROR)
        return
    stdout.write(
        f"{format_number(left)} {operation.symbol} "
        f"{format_number(right)} = {format_number(result)}\n"
    )


def run(stdin: Optional[TextIO] = None, stdout: Optional[TextIO] = None) -> int:
    """Executa o ciclo principal da calculadora.

    :param stdin: stream de entrada (por omissão ``sys.stdin``).
    :param stdout: stream de saída (por omissão ``sys.stdout``).
    :return: código de saída do processo (``0`` em saída normal ou EOF).
    """
    stdin = sys.stdin if stdin is None else stdin
    stdout = sys.stdout if stdout is None else stdout

    while True:
        stdout.write(MENU_TEXT)
        choice = _read_line(stdin, stdout, OPTION_PROMPT)
        if choice is None:
            return 0
        if choice == EXIT_KEY:
            stdout.write(FAREWELL_MESSAGE)
            return 0

        operation = OPERATIONS_BY_KEY.get(choice)
        if operation is None:
            stdout.write(INVALID_OPTION_MESSAGE)
            continue

        left = _prompt_number(stdin, stdout, FIRST_NUMBER_PROMPT)
        if left is None:
            return 0
        right = _prompt_number(stdin, stdout, SECOND_NUMBER_PROMPT)
        if right is None:
            return 0

        _execute(operation, left, right, stdout)


def main() -> int:
    """Ponto de entrada usado pela aplicação e pelos testes de integração."""
    return run()
