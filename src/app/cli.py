"""Ponto de entrada da aplicação de consola.

Ordem de arranque: validação de argumentos (``argparse``), leitura da
configuração, configuração do logging e só depois qualquer log de aplicação.
"""

from __future__ import annotations

import argparse
import logging
from collections.abc import Sequence

from app import __version__
from app.config import ENV_LOG_LEVEL, describe_invalid_log_level, load_settings
from app.logging_setup import configure_logging

PROG_NAME = "app"
DESCRIPTION = (
    "Aplicação de consola de exemplo, com configuração por variáveis de "
    "ambiente e logging base em stderr."
)

logger = logging.getLogger(__name__)


def build_parser() -> argparse.ArgumentParser:
    """Constrói o parser de argumentos da aplicação."""
    parser = argparse.ArgumentParser(prog=PROG_NAME, description=DESCRIPTION)
    parser.add_argument(
        "--version",
        action="version",
        version=f"%(prog)s {__version__}",
        help="mostra a versão do pacote e termina",
    )
    parser.add_argument(
        "--name",
        metavar="NOME",
        default="mundo",
        help="nome a usar na saudação (por omissão: %(default)s)",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """Executa a aplicação e devolve o código de saída do processo.

    ``argparse`` termina o processo com código 0 em ``--help``/``--version`` e
    com código 2 em argumentos inválidos, escrevendo o erro de utilização em
    ``stderr``.
    """
    args = build_parser().parse_args(argv)

    settings = load_settings()
    configure_logging(settings.log_level)

    warning = describe_invalid_log_level(settings)
    if warning is not None:
        logger.warning(warning)

    logger.debug(
        "Configuração carregada de %s: nível efetivo %s",
        ENV_LOG_LEVEL,
        settings.log_level_name,
    )
    logger.info("Aplicação iniciada (nível de log %s)", settings.log_level_name)

    print(f"Olá, {args.name}!")

    logger.debug("Execução concluída sem erros")
    return 0


__all__ = ["DESCRIPTION", "PROG_NAME", "build_parser", "main"]
