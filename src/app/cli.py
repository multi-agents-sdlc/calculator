"""Ponto de entrada da aplicação de consola.

Contém apenas a análise de argumentos e a configuração de logging. Não existe
lógica de negócio neste esqueleto: cada nova funcionalidade deve ser adicionada
em módulos próprios e chamada a partir de :func:`main`.
"""

from __future__ import annotations

import argparse
from typing import Sequence

from . import __version__
from .logging_config import configure_logging

__all__ = ["DESCRIPTION", "EPILOG", "PROG", "build_parser", "main"]

#: Nome apresentado nas mensagens de utilização.
PROG = "app"

#: Descrição impressa por ``--help``.
DESCRIPTION = (
    "Aplicação de consola (esqueleto): valida argumentos, configura logging e "
    "serve de base a novas funcionalidades."
)

EPILOG = (
    "O nível de log é controlado pela variável de ambiente APP_LOG_LEVEL "
    "(por omissão: INFO)."
)


def build_parser() -> argparse.ArgumentParser:
    """Constrói o parser de argumentos da aplicação.

    Opções desconhecidas produzem uma mensagem de erro em ``stderr`` e código de
    saída ``2`` (comportamento predefinido de :mod:`argparse`).
    """
    parser = argparse.ArgumentParser(
        prog=PROG,
        description=DESCRIPTION,
        epilog=EPILOG,
    )
    parser.add_argument(
        "--version",
        action="version",
        version=f"%(prog)s {__version__}",
        help="Mostra a versão da aplicação e termina.",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """Executa a aplicação.

    Args:
        argv: argumentos da linha de comandos sem o nome do programa; quando
            ``None`` são usados ``sys.argv[1:]``.

    Returns:
        Código de saída do processo (``0`` em sucesso). Erros de argumentos são
        tratados pelo :mod:`argparse`, que termina com código ``2``.
    """
    parser = build_parser()
    args = parser.parse_args(argv)

    logger = configure_logging()

    logger.debug("Versão em execução: %s", __version__)
    logger.debug("Argumentos analisados: %s", sorted(vars(args)))
    logger.info("Aplicação pronta (sem operações a executar).")

    return 0
