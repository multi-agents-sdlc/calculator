"""Ponto de entrada de linha de comando da aplicação ``app``."""

from __future__ import annotations

import argparse
import logging
import sys
from collections.abc import Sequence
from importlib import metadata

from app import __version__
from app.logging_config import LOG_LEVEL_ENV_VAR, configure_logging

#: Nome usado como ``prog`` do parser e nos logs.
APP_NAME = "app"

#: Descrição apresentada em ``--help``.
DESCRIPTION = "Esqueleto executável de uma aplicação de consola em Python."

#: Nome da distribuição usado para ler a versão dos metadados instalados.
DISTRIBUTION_NAME = "app"

LOG = logging.getLogger(__name__)


def get_version() -> str:
    """Devolve a versão declarada nos metadados do pacote distribuído.

    Recorre a :mod:`importlib.metadata` e, caso o pacote não esteja instalado
    (ex.: execução directa a partir de ``src/``), usa ``app.__version__``.
    """
    try:
        return metadata.version(DISTRIBUTION_NAME)
    except metadata.PackageNotFoundError:  # pragma: no cover - só fora do venv
        return __version__


def build_parser() -> argparse.ArgumentParser:
    """Constrói o parser de argumentos da aplicação."""
    parser = argparse.ArgumentParser(
        prog=APP_NAME,
        description=DESCRIPTION,
        formatter_class=argparse.ArgumentDefaultsHelpFormatter,
    )
    parser.add_argument(
        "--version",
        action="version",
        version=f"%(prog)s {get_version()}",
        help="Mostra a versão da aplicação e termina.",
    )
    parser.add_argument(
        "--log-level",
        metavar="LEVEL",
        default=None,
        help=(
            "Nível de logging (DEBUG, INFO, WARNING, ERROR, CRITICAL). "
            f"Sobrepõe {LOG_LEVEL_ENV_VAR}."
        ),
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """Executa a aplicação.

    Args:
        argv: Argumentos de linha de comando. ``None`` usa ``sys.argv[1:]``.

    Returns:
        Código de saída do processo (``0`` em sucesso). Argumentos inválidos são
        tratados pelo ``argparse``, que imprime o erro em ``stderr`` e termina
        com código ``2``.
    """
    parser = build_parser()
    args = parser.parse_args(argv)

    level = configure_logging(args.log_level)
    LOG.debug("Nível de log efetivo: %s", logging.getLevelName(level))
    LOG.info("%s iniciada.", APP_NAME)
    return 0


if __name__ == "__main__":  # pragma: no cover
    sys.exit(main())
