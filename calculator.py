"""Calculadora de consola.

Aplicação de linha de comandos que expõe adição, subtração, multiplicação e
divisão através de um menu interativo. Não usa base de dados, rede ou
autenticação: toda a interação acontece com a entrada e saída padrão.

Execução:
    python3 calculator.py
"""

from __future__ import annotations

import sys
from decimal import Decimal, InvalidOperation, localcontext
from typing import Callable, Optional, TextIO

# Precisão usada nas divisões para evitar resultados com 28 dígitos.
DIVISION_PRECISION = 12

MENU_TITLE = "=== Calculadora ==="
EXIT_KEY = "5"
EXIT_LABEL = "Sair"

PROMPT_CHOICE = "Escolha uma opção: "
PROMPT_FIRST_OPERAND = "Primeiro número: "
PROMPT_SECOND_OPERAND = "Segundo número: "

MESSAGE_FAREWELL = "A encerrar a calculadora. Até breve!"
MESSAGE_EOF = "Entrada terminada. A encerrar a calculadora."
MESSAGE_INVALID_OPTION = "Opção inválida: '{value}'. Escolha uma opção de 1 a {last}."
MESSAGE_INVALID_NUMBER = (
    "Entrada inválida: '{value}' não é um número. "
    "Introduza um valor numérico (ex.: 4 ou 2.5)."
)
MESSAGE_DIVISION_BY_ZERO = "Erro: não é possível dividir por zero."
MESSAGE_RESULT = "Resultado ({label}): {value}"


def add(first: Decimal, second: Decimal) -> Decimal:
    """Devolve a soma de dois operandos."""

    return first + second


def subtract(first: Decimal, second: Decimal) -> Decimal:
    """Devolve a diferença entre dois operandos."""

    return first - second


def multiply(first: Decimal, second: Decimal) -> Decimal:
    """Devolve o produto de dois operandos."""

    return first * second


def divide(first: Decimal, second: Decimal) -> Decimal:
    """Devolve o quociente, rejeitando divisor zero."""

    if second == 0:
        raise ValueError(MESSAGE_DIVISION_BY_ZERO)
    with localcontext() as context:
        context.prec = DIVISION_PRECISION
        return first / second


Operation = Callable[[Decimal, Decimal], Decimal]

OPERATIONS: dict[str, tuple[str, Operation]] = {
    "1": ("Adição", add),
    "2": ("Subtração", subtract),
    "3": ("Multiplicação", multiply),
    "4": ("Divisão", divide),
}


def parse_operand(raw: str) -> Decimal:
    """Converte texto introduzido pelo utilizador num número decimal."""

    candidate = raw.strip().replace(",", ".")
    try:
        value = Decimal(candidate)
    except (InvalidOperation, ValueError) as error:
        raise ValueError(MESSAGE_INVALID_NUMBER.format(value=raw.strip())) from error
    if not value.is_finite():
        raise ValueError(MESSAGE_INVALID_NUMBER.format(value=raw.strip()))
    return value


def format_number(value: Decimal) -> str:
    """Formata um resultado sem zeros ou notação científica desnecessários."""

    if value == 0:
        return "0"
    return format(value.normalize(), "f")


def print_menu(outstream: TextIO) -> None:
    """Escreve o menu principal no fluxo de saída."""

    lines = ["", MENU_TITLE]
    for key, (label, _) in OPERATIONS.items():
        lines.append(f"  {key} - {label}")
    lines.append(f"  {EXIT_KEY} - {EXIT_LABEL}")
    outstream.write("\n".join(lines) + "\n")
    outstream.flush()


def _read_line(instream: TextIO, outstream: TextIO, prompt: str) -> Optional[str]:
    """Lê uma linha do utilizador; devolve ``None`` quando a entrada termina."""

    outstream.write(prompt)
    outstream.flush()
    line = instream.readline()
    if line == "":
        return None
    return line.strip()


def _read_operand(instream: TextIO, outstream: TextIO, prompt: str) -> Optional[Decimal]:
    """Pede um operando até obter um número válido."""

    while True:
        raw = _read_line(instream, outstream, prompt)
        if raw is None:
            return None
        try:
            return parse_operand(raw)
        except ValueError as error:
            outstream.write(f"{error}\n")
            outstream.flush()


def _finish(target: TextIO, message: str) -> int:
    """Escreve a mensagem final e devolve o código de saída."""

    target.write(f"\n{message}\n")
    target.flush()
    return 0


def run(instream: Optional[TextIO] = None, outstream: Optional[TextIO] = None) -> int:
    """Corre o ciclo do menu e devolve o código de saída do processo."""

    source = sys.stdin if instream is None else instream
    target = sys.stdout if outstream is None else outstream
    last_option = EXIT_KEY

    print_menu(target)

    while True:
        choice = _read_line(source, target, PROMPT_CHOICE)
        if choice is None:
            return _finish(target, MESSAGE_EOF)

        if choice == EXIT_KEY:
            target.write(f"{MESSAGE_FAREWELL}\n")
            target.flush()
            return 0

        operation = OPERATIONS.get(choice)
        if operation is None:
            target.write(MESSAGE_INVALID_OPTION.format(value=choice, last=last_option) + "\n")
            target.flush()
            print_menu(target)
            continue

        label, apply_operation = operation

        first_operand = _read_operand(source, target, PROMPT_FIRST_OPERAND)
        if first_operand is None:
            return _finish(target, MESSAGE_EOF)

        second_operand = _read_operand(source, target, PROMPT_SECOND_OPERAND)
        if second_operand is None:
            return _finish(target, MESSAGE_EOF)

        try:
            result = apply_operation(first_operand, second_operand)
        except ValueError as error:
            target.write(f"{error}\n")
        else:
            target.write(MESSAGE_RESULT.format(label=label, value=format_number(result)) + "\n")
        target.flush()

        # Depois de cada operação (ou erro) o menu volta a ser apresentado.
        print_menu(target)


def main() -> int:
    """Ponto de entrada da aplicação de consola."""

    try:
        return run()
    except KeyboardInterrupt:
        sys.stdout.write(f"\n{MESSAGE_FAREWELL}\n")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
