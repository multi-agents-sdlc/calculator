"""Interface de linha de comandos da aplicação."""

from __future__ import annotations

import argparse
import logging
from collections.abc import Sequence

from app import __version__
from app.logging_config import configure_logging

PROG = "calculator"
DESCRIPTION = "Esqueleto executável de aplicação de consola em Python."
HELP_VERSION = "Mostra a versão da aplicação e termina."

LOG = logging.getLogger("app.cli")


def build_parser() -> argparse.ArgumentParser:
    """Constrói o parser de argumentos da aplicação."""
    parser = argparse.ArgumentParser(prog=PROG, description=DESCRIPTION)
    parser.add_argument(
        "--version",
        action="version",
        version=f"%(prog)s {__version__}",
        help=HELP_VERSION,
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """Executa a aplicação e devolve o código de saída do processo."""
    build_parser().parse_args(argv)

    level = configure_logging()
    LOG.debug("Nível de log efetivo: %s", logging.getLevelName(level))
    LOG.info("Aplicação pronta (versão %s).", __version__)
    return 0


def run() -> None:
    """Ponto de entrada usado pelo comando de consola."""
    raise SystemExit(main())
