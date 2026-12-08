"""Command line interface for the calculator.

Thin transport layer: it turns text into numbers, calls the application layer
and renders the result. All arithmetic lives in :mod:`calculator.operations`.
"""

from __future__ import annotations

import argparse
import math
import sys
from typing import Optional, Sequence, TextIO

from calculator.calculator import available_operations, evaluate, resolve
from calculator.errors import CalculatorError, InvalidOperandError

PROMPT = "calc> "
EXIT_COMMANDS = frozenset({"quit", "exit", "q", "sair"})
HELP_COMMANDS = frozenset({"help", "?", "h", "ajuda"})
EXIT_INVALID_INPUT = 2


def parse_number(raw: str) -> float:
    """Convert user input into a finite float.

    Accepts both ``1.5`` and ``1,5`` (single decimal comma), which is what a
    Portuguese keyboard produces by habit.
    """
    text = raw.strip()
    if not text:
        raise InvalidOperandError("empty value is not a number")
    normalised = text.replace(",", ".") if "," in text and "." not in text else text
    try:
        value = float(normalised)
    except ValueError:
        raise InvalidOperandError(f"{text!r} is not a valid number") from None
    if not math.isfinite(value):
        raise InvalidOperandError(f"{text!r} must be a finite number")
    return value


def format_result(value: int | float) -> str:
    """Render a number without a pointless ``.0`` but without losing precision."""
    if isinstance(value, int):
        return str(value)
    if value.is_integer() and abs(value) < 1e16:
        return str(int(value))
    return f"{value:.12g}"


def format_help() -> str:
    """Build the help block from the operation catalogue."""
    lines = ["Operações disponíveis:"]
    for spec in available_operations():
        lines.append(f"  {spec.usage:<18} {spec.symbol:<5} {spec.description}")
    lines.append("")
    lines.append("Exemplos:")
    lines.append("  add 2 3          -> 5")
    lines.append("  divide 7 2       -> 3.5")
    lines.append("  sqrt 9           -> 3")
    lines.append("Escreve 'quit' para sair.")
    return "\n".join(lines) + "\n"


def run_expression(expression: str) -> str:
    """Evaluate a whitespace separated expression such as ``add 2 3``."""
    tokens = expression.split()
    if not tokens:
        raise InvalidOperandError("empty expression")
    spec = resolve(tokens[0])
    operands = [parse_number(token) for token in tokens[1:]]
    return format_result(evaluate(spec.name, operands))


def run_repl(
    stdin: Optional[TextIO] = None,
    stdout: Optional[TextIO] = None,
    stderr: Optional[TextIO] = None,
) -> int:
    """Interactive loop. Recoverable errors are reported without exiting."""
    in_stream = sys.stdin if stdin is None else stdin
    out_stream = sys.stdout if stdout is None else stdout
    err_stream = sys.stderr if stderr is None else stderr

    out_stream.write("Calculadora — escreve 'help' para ver as operações.\n")
    while True:
        out_stream.write(PROMPT)
        out_stream.flush()
        line = in_stream.readline()
        if not line:
            out_stream.write("\n")
            return 0
        command = line.strip()
        if not command:
            continue
        lowered = command.lower()
        if lowered in EXIT_COMMANDS:
            return 0
        if lowered in HELP_COMMANDS:
            out_stream.write(format_help())
            continue
        try:
            out_stream.write(run_expression(command) + "\n")
        except CalculatorError as error:
            err_stream.write(f"error [{error.code}]: {error.message}\n")
        out_stream.flush()


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="calculator",
        description=(
            "Calculadora com adição, subtração, multiplicação, divisão "
            "e raiz quadrada."
        ),
        epilog="Sem argumentos, arranca o modo interativo.",
    )
    parser.add_argument(
        "-o",
        "--operation",
        metavar="NOME",
        help="operação a executar (add, subtract, multiply, divide, square_root)",
    )
    parser.add_argument(
        "-l",
        "--list-operations",
        action="store_true",
        help="lista as operações disponíveis e termina",
    )
    parser.add_argument(
        "expression",
        nargs="*",
        metavar="ARG",
        help="operandos, ou uma expressão completa como 'add 2 3'",
    )
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = build_parser().parse_args(argv)

    if args.list_operations:
        sys.stdout.write(format_help())
        return 0

    if args.operation or args.expression:
        try:
            if args.operation:
                operands = [parse_number(token) for token in args.expression]
                output = format_result(evaluate(args.operation, operands))
            else:
                output = run_expression(" ".join(args.expression))
        except CalculatorError as error:
            sys.stderr.write(f"error [{error.code}]: {error.message}\n")
            return EXIT_INVALID_INPUT
        sys.stdout.write(output + "\n")
        return 0

    return run_repl()


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())
