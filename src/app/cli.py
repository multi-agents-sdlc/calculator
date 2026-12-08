"""Ponto de entrada da linha de comandos."""

from __future__ import annotations

import argparse
import logging
from collections.abc import Sequence

from app import __version__
from app.logging_config import configure_logging

DESCRIPTION = "Aplicação de consola de exemplo: esqueleto executável, sem comandos de negócio."


def build_parser() -> argparse.ArgumentParser:
    """Constrói o parser de argumentos da aplicação."""
    parser = argparse.ArgumentParser(prog="app", description=DESCRIPTION)
    parser.add_argument(
        "--version",
        action="version",
        version=f"%(prog)s {__version__}",
        help="mostra a versão do pacote e termina",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """Executa a aplicação e devolve o código de saída do processo."""
    parser = build_parser()
    parser.parse_args(argv)

    level = configure_logging()
    logger = logging.getLogger(__name__)
    logger.debug("Nível de log efectivo: %s.", logging.getLevelName(level))
    logger.info("Aplicação iniciada na versão %s.", __version__)

    print(f"app {__version__} (esqueleto pronto)")

    logger.info("Execução concluída.")
    return 0
