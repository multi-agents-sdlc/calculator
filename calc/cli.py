"""Interface de linha de comandos da calculadora.

Responsabilidades deste módulo (esqueleto):

- ler o modo interativo (prompt) quando não existem argumentos;
- ler operação e operandos a partir dos argumentos, quando existem;
- tratar o comando de saída (``sair``) sem stack trace;
- validar a operação e os operandos e despachar o cálculo para a função
  registada em :mod:`calc.operations`.

A aritmética não é implementada aqui nem no registo de operações nesta tarefa.
"""

from __future__ import annotations

import math
import sys
from typing import Sequence

from .operations import (
    Number,
    Operation,
    UnknownOperationError,
    describe_operations,
    resolve_operation,
)

BANNER = "Calculadora. Escreva 'sair' para terminar."
PROMPT_OPERATION = f"Operação ({describe_operations()}): "
PROMPT_LEFT = "Operando 1: "
PROMPT_RIGHT = "Operando 2: "

EXIT_COMMANDS = frozenset({"sair", "exit", "quit", "q"})
USAGE = "utilização: python -m calc <operação> <operando1> <operando2>"
HELP_COMMANDS = frozenset({"-h", "--help", "ajuda"})

EXIT_SUCCESS = 0
EXIT_CALCULATION_ERROR = 1
EXIT_USAGE_ERROR = 2

EXIT_HINT = "Introduza um número (ex.: 2, -3.5 ou 2,5)."


class InvalidOperandError(ValueError):
    """O texto introduzido não representa um número válido."""


class CalculationError(RuntimeError):
    """Falha conhecida durante o cálculo (ex.: divisão por zero)."""


class _ExitRequested(Exception):
    """Sinaliza que o utilizador pediu para terminar a sessão interativa."""


def is_exit_command(text: str) -> bool:
    """Indica se o texto introduzido é o comando de saída."""

    return text.strip().casefold() in EXIT_COMMANDS


def parse_operand(text: str, field: str = "operando") -> Number:
    """Converte o texto de um operando em número.

    Aceita ponto ou vírgula como separador decimal e preserva inteiros como
    ``int`` (para que ``2 + 3`` apresente ``5`` e não ``5.0``).
    """

    normalized = text.strip()
    if not normalized:
        raise InvalidOperandError(f"{field} inválido: {EXIT_HINT}")

    candidate = normalized.replace(",", ".")
    try:
        return int(candidate)
    except ValueError:
        pass

    try:
        value = float(candidate)
    except ValueError:
        raise InvalidOperandError(
            f"{field} inválido: '{normalized}'. {EXIT_HINT}"
        ) from None

    if not math.isfinite(value):
        raise InvalidOperandError(
            f"{field} inválido: '{normalized}'. {EXIT_HINT}"
        )
    return value


def format_number(value: Number) -> str:
    """Representa o resultado de forma decimal consistente."""

    if isinstance(value, int):
        return str(value)
    if value.is_integer():
        return f"{value:.1f}"
    return f"{value:.12g}"


def _emit_error(message: str) -> None:
    print(f"Erro: {message}", file=sys.stderr)


def _read(prompt: str) -> str:
    """Lê uma linha do utilizador, convertendo o comando de saída em saída limpa."""

    try:
        answer = input(prompt)
    except EOFError:
        print()
        raise _ExitRequested from None
    if is_exit_command(answer):
        raise _ExitRequested
    return answer


def _read_operand(prompt: str, field: str) -> Number:
    return parse_operand(_read(prompt), field)


def _calculate(operation: Operation, left: Number, right: Number) -> Number:
    """Despacha o cálculo, traduzindo falhas conhecidas em ``CalculationError``."""

    try:
        return operation.calculate(left, right)
    except ZeroDivisionError as exc:
        raise CalculationError(
            "divisão por zero não é permitida; indique outro divisor."
        ) from exc
    except NotImplementedError as exc:
        raise CalculationError(str(exc)) from exc


def run_interactive() -> int:
    """Corre a sessão interativa até ao comando de saída."""

    print(BANNER)
    while True:
        try:
            operation = resolve_operation(_read(PROMPT_OPERATION))
            left = _read_operand(PROMPT_LEFT, "operando 1")
            right = _read_operand(PROMPT_RIGHT, "operando 2")
            result = _calculate(operation, left, right)
        except _ExitRequested:
            return EXIT_SUCCESS
        except (UnknownOperationError, InvalidOperandError, CalculationError) as exc:
            _emit_error(str(exc))
            continue
        except (KeyboardInterrupt, EOFError):
            print()
            return EXIT_SUCCESS

        print(f"Resultado: {format_number(result)}")


def run_once(arguments: Sequence[str]) -> int:
    """Executa um único cálculo a partir dos argumentos da linha de comandos."""

    if len(arguments) != 3:
        _emit_error(USAGE)
        return EXIT_USAGE_ERROR

    operation_text, left_text, right_text = arguments
    try:
        operation = resolve_operation(operation_text)
        left = parse_operand(left_text, "operando 1")
        right = parse_operand(right_text, "operando 2")
    except (UnknownOperationError, InvalidOperandError) as exc:
        _emit_error(str(exc))
        return EXIT_USAGE_ERROR

    try:
        result = _calculate(operation, left, right)
    except CalculationError as exc:
        _emit_error(str(exc))
        return EXIT_CALCULATION_ERROR

    print(format_number(result))
    return EXIT_SUCCESS


def main(argv: Sequence[str] | None = None) -> int:
    """Ponto de entrada da CLI; devolve o código de saída do processo."""

    arguments = list(sys.argv[1:] if argv is None else argv)

    if not arguments:
        return run_interactive()

    if arguments[0] in HELP_COMMANDS:
        print(USAGE)
        print(f"Operações válidas: {describe_operations()}.")
        print(f"Comando de saída no modo interativo: {', '.join(sorted(EXIT_COMMANDS))}.")
        return EXIT_SUCCESS

    return run_once(arguments)
