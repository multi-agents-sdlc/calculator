"""Ponto de entrada da aplicacao de consola."""

from __future__ import annotations

import argparse
import logging
import sys
from collections.abc import Sequence

from calculator import __version__

PROG = "calculator"
DESCRIPTION = "Calculadora de consola: esqueleto inicial com CLI, logging e testes base."
EPILOG = "Sem comandos de negocio nesta versao: ajuda em stdout, diagnostico em stderr."

LOGGER_NAME = "calculator"
LOG_FORMAT = "%(levelname)s %(name)s: %(message)s"

EXIT_OK = 0

LOGGER = logging.getLogger(LOGGER_NAME)


def build_parser() -> argparse.ArgumentParser:
    """Cria o parser de argumentos usado pelo ponto de entrada de consola."""
    parser = argparse.ArgumentParser(prog=PROG, description=DESCRIPTION, epilog=EPILOG)
    parser.add_argument(
        "-v",
        "--verbose",
        action="count",
        default=0,
        help="aumenta o diagnostico (-v: INFO, -vv: DEBUG); escreve sempre em stderr",
    )
    parser.add_argument(
        "--version",
        action="version",
        version=f"%(prog)s {__version__}",
        help="mostra a versao da aplicacao e termina",
    )
    return parser


def resolve_log_level(verbosity: int) -> int:
    """Converte o contador de verbosidade no nivel de logging correspondente."""
    if verbosity <= 0:
        return logging.WARNING
    if verbosity == 1:
        return logging.INFO
    return logging.DEBUG


def configure_logging(verbosity: int) -> logging.Logger:
    """Envia diagnostico para stderr, deixando stdout reservado a saida normal."""
    app_logger = logging.getLogger(LOGGER_NAME)
    app_logger.setLevel(resolve_log_level(verbosity))
    app_logger.propagate = False

    for existing in app_logger.handlers[:]:
        app_logger.removeHandler(existing)

    handler = logging.StreamHandler(stream=sys.stderr)
    handler.setFormatter(logging.Formatter(LOG_FORMAT))
    app_logger.addHandler(handler)

    return app_logger


def main(argv: Sequence[str] | None = None) -> int:
    """Executa a aplicacao e devolve o codigo de saida do processo."""
    parser = build_parser()
    args = parser.parse_args(argv)

    configure_logging(args.verbose)
    LOGGER.debug("verbosidade resolvida para nivel %s", resolve_log_level(args.verbose))
    LOGGER.info("%s %s pronta a executar", PROG, __version__)

    parser.print_help(sys.stdout)

    LOGGER.debug("ajuda apresentada; nenhum comando de negocio implementado")
    return EXIT_OK
