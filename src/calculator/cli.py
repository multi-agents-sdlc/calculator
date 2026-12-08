"""Ponto de entrada da aplicação de consola.

A saída normal do programa é escrita em stdout; todas as mensagens de
diagnóstico passam pelo logger e vão para stderr, pelo que nunca se
misturam com o resultado.
"""

from __future__ import annotations

import argparse
import logging
import sys
from collections.abc import Sequence

from calculator import __version__

LOGGER = logging.getLogger("calculator")

DESCRIPTION = "Aplicação de consola de exemplo para operações aritméticas simples."

LOG_FORMAT = "%(levelname)s %(name)s: %(message)s"

EXIT_OK = 0
EXIT_USAGE = 2


def build_parser() -> argparse.ArgumentParser:
    """Constrói o parser de argumentos da aplicação."""
    parser = argparse.ArgumentParser(
        prog="calculator",
        description=DESCRIPTION,
        epilog="Executado sem argumentos, apresenta esta mensagem de ajuda.",
    )
    parser.add_argument(
        "-V",
        "--version",
        action="version",
        version=f"%(prog)s {__version__}",
        help="mostra a versão da aplicação e termina",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
        help="ativa mensagens de diagnóstico no logger (stderr)",
    )
    parser.add_argument(
        "operand",
        nargs="*",
        metavar="OPERANDO",
        help="números inteiros a somar; sem operandos é apresentada a ajuda",
    )
    return parser


def configure_logging(verbose: bool) -> None:
    """Configura o logger para escrever em stderr no nível adequado."""
    LOGGER.handlers.clear()
    handler = logging.StreamHandler(sys.stderr)
    handler.setFormatter(logging.Formatter(LOG_FORMAT))
    LOGGER.addHandler(handler)
    LOGGER.setLevel(logging.DEBUG if verbose else logging.WARNING)
    LOGGER.propagate = False


def parse_operands(values: Sequence[str]) -> list[int]:
    """Converte os operandos textuais em inteiros, com erro explícito."""
    operands: list[int] = []
    for value in values:
        try:
            operands.append(int(value))
        except ValueError:
            raise ValueError(
                f"operando inválido: {value!r} (esperado um número inteiro)"
            ) from None
    return operands


def main(argv: Sequence[str] | None = None) -> int:
    """Executa a aplicação e devolve o código de saída do processo."""
    parser = build_parser()
    args = parser.parse_args(argv)
    configure_logging(verbose=args.verbose)
    LOGGER.debug("opções: verbose=%s operandos=%s", args.verbose, args.operand)

    if not args.operand:
        parser.print_help()
        return EXIT_OK

    try:
        operands = parse_operands(args.operand)
    except ValueError as error:
        print(f"calculator: erro: {error}", file=sys.stderr)
        LOGGER.debug("falha ao interpretar os operandos", exc_info=True)
        return EXIT_USAGE

    LOGGER.debug("a calcular a soma de %d operando(s)", len(operands))
    print(sum(operands))
    return EXIT_OK


def run() -> None:
    """Wrapper usado pelo console script para terminar com o código correto."""
    raise SystemExit(main())
