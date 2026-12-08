"""Interface de linha de comandos da aplicação Calculator."""

from __future__ import annotations

import argparse
import logging
import sys
from collections.abc import Callable, Sequence

from calculator import __version__
from calculator.core import CalculationError, add, divide, multiply, subtract
from calculator.logging_config import configure_logging

PROG = "calculator"
DESCRIPTION = "Aplicação de consola Calculator: aritmética simples na linha de comandos."
EPILOG = "Exemplo: calculator add 2 3"

logger = logging.getLogger(__name__)

Operation = Callable[[float, float], float]

OPERATIONS: dict[str, Operation] = {
    "add": add,
    "subtract": subtract,
    "multiply": multiply,
    "divide": divide,
}


def _summary(operation: Operation) -> str:
    """Primeira linha da docstring da operação, usada na ajuda do comando."""
    doc = (operation.__doc__ or operation.__name__).strip()
    return doc.splitlines()[0].rstrip(".")


def build_parser() -> argparse.ArgumentParser:
    """Constrói o parser de argumentos usado pelos pontos de entrada."""
    parser = argparse.ArgumentParser(prog=PROG, description=DESCRIPTION, epilog=EPILOG)
    parser.add_argument(
        "-v",
        "--verbose",
        action="count",
        default=0,
        help=(
            "aumenta a verbosidade dos diagnósticos (-v: INFO, -vv: DEBUG); "
            "escritos no logger em stderr"
        ),
    )
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")

    subparsers = parser.add_subparsers(dest="command", metavar="COMANDO", title="comandos")
    for name, operation in OPERATIONS.items():
        subparser = subparsers.add_parser(
            name,
            help=_summary(operation),
            description=_summary(operation),
        )
        subparser.add_argument("left", type=float, metavar="A", help="primeiro operando")
        subparser.add_argument("right", type=float, metavar="B", help="segundo operando")

    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """Executa a aplicação e devolve o código de saída do processo."""
    parser = build_parser()
    args = parser.parse_args(argv)

    configure_logging(args.verbose)
    logger.debug("Argumentos analisados: %s", vars(args))

    if args.command is None:
        parser.print_help()
        return 0

    operation = OPERATIONS[args.command]
    try:
        result = operation(args.left, args.right)
    except CalculationError as exc:
        logger.debug("Operação %s falhou: %s", args.command, exc)
        print(f"erro: {exc}", file=sys.stderr)
        return 1

    logger.debug("Resultado de %s: %s", args.command, result)
    print(result)
    return 0
