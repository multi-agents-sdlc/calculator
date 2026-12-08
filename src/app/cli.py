"""Ponto de entrada da interface de linha de comandos (CLI) da aplicação.

Responsabilidades deste módulo:

* interpretar argumentos com :mod:`argparse`;
* imprimir ``--help``/``--version`` (versão lida dos metadados do pacote,
  sem duplicar a string em código);
* configurar o logging da aplicação;
* devolver um código de saída: ``0`` em sucesso e ``2`` em erro de argumentos.

Este módulo **não** deve conter lógica de domínio.

Nota sobre códigos de saída: :class:`argparse.ArgumentParser` sinaliza
``--help``/``--version`` (código 0) e erros de utilização (código 2) através de
``SystemExit``. Para que :func:`main` seja testável e devolva sempre um ``int``,
essa exceção é capturada aqui e convertida no código de saída — ``main`` nunca
chama ``sys.exit``.
"""

from __future__ import annotations

import argparse
import logging
from importlib import metadata
from typing import Final

from app.logging_config import DEFAULT_LOG_LEVEL, configure_logging

PROG: Final = "app"
"""Nome usado nas mensagens de utilização."""

DISTRIBUTION_NAME: Final = "calculator"
"""Distribuição de onde a versão é lida (fonte única de verdade)."""

FALLBACK_VERSION: Final = "0.0.0+unknown"
"""Versão devolvida quando a distribuição ainda não está instalada."""

EXIT_OK: Final = 0
"""Sucesso."""

EXIT_USAGE_ERROR: Final = 2
"""Erro de argumentos de linha de comandos (mesmo código do argparse)."""

LOG_LEVEL_HELP: Final = (
    "nível de logging (por omissão lê APP_LOG_LEVEL; "
    f"recai em {logging.getLevelName(DEFAULT_LOG_LEVEL)})"
)

DESCRIPTION: Final = (
    "Aplicação de consola do projeto calculator. "
    "Nesta fase expõe apenas a interface base (--help/--version)."
)

__all__ = [
    "DESCRIPTION",
    "DISTRIBUTION_NAME",
    "EXIT_OK",
    "EXIT_USAGE_ERROR",
    "PROG",
    "build_parser",
    "get_version",
    "main",
]


def get_version() -> str:
    """Devolve a versão declarada nos metadados da distribuição instalada."""
    try:
        return metadata.version(DISTRIBUTION_NAME)
    except metadata.PackageNotFoundError:
        # Execução a partir do código-fonte sem instalação (ex.: PYTHONPATH=src).
        return FALLBACK_VERSION


def build_parser() -> argparse.ArgumentParser:
    """Constrói o parser da CLI (``--help`` é gerado pelo argparse)."""
    parser = argparse.ArgumentParser(prog=PROG, description=DESCRIPTION)
    parser.add_argument(
        "--version",
        action="version",
        version=get_version(),
        help="mostra a versão da aplicação e termina",
    )
    parser.add_argument(
        "-l",
        "--log-level",
        metavar="NÍVEL",
        default=None,
        help=LOG_LEVEL_HELP,
    )
    return parser


def _coerce_exit_code(code: object) -> int:
    """Normaliza o código de saída sinalizado pelo argparse num ``int``."""
    if code is None:
        return EXIT_OK
    if isinstance(code, int):
        return int(code)
    try:
        return int(str(code))
    except (TypeError, ValueError):
        return EXIT_USAGE_ERROR


def main(argv: list[str] | None = None) -> int:
    """Executa a CLI e devolve o código de saída.

    Args:
        argv: Lista de argumentos sem o nome do programa. Quando ``None``,
            são usados ``sys.argv[1:]`` (comportamento padrão do argparse).

    Returns:
        ``0`` em sucesso (incluindo ``--help``/``--version``) e ``2`` em erro
        de argumentos. A função nunca chama ``sys.exit``.
    """
    parser = build_parser()
    try:
        args = parser.parse_args(argv)
    except SystemExit as exit_request:  # --help/--version (0) e erros de uso (2)
        return _coerce_exit_code(exit_request.code)

    logger = configure_logging(args.log_level)
    logger.debug(
        "CLI executada (prog=%s, nível efetivo=%s).",
        PROG,
        logging.getLevelName(logger.getEffectiveLevel()),
    )
    return EXIT_OK
