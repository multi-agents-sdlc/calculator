"""Ponto de entrada da aplicação de consola ``calculator``.

O módulo expõe :func:`main`, que aceita ``argv`` injetável para permitir
testes determinísticos sem depender de ``sys.argv``.
"""

from __future__ import annotations

import argparse
import logging
import sys
from collections.abc import Sequence
from typing import Final

from calculator import __version__

APP_NAME: Final = "calculator"
DESCRIPTION: Final = "Calculadora de linha de comandos (esqueleto inicial da aplicação)."

EXIT_OK: Final = 0
EXIT_USAGE: Final = 2

LOGGER = logging.getLogger(__name__)

#: Nível de logging associado a cada grau de verbosidade (``-v``, ``-vv``, ...).
_VERBOSITY_LEVELS: Final[dict[int, int]] = {
    0: logging.WARNING,
    1: logging.INFO,
}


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
        version=f"%(prog)s {__version__}",
        help="Mostra a versão da aplicação e termina.",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="count",
        default=0,
        help="Aumenta a verbosidade dos diagnósticos escritos no logger (repetível).",
    )
    return parser


def configure_logging(verbosity: int = 0) -> None:
    """Configura o logger raiz para escrever diagnósticos em ``stderr``.

    Os diagnósticos nunca são escritos em ``stdout``, pelo que não se misturam
    com a saída normal do programa.
    """
    if verbosity > 1:
        level = logging.DEBUG
    else:
        level = _VERBOSITY_LEVELS.get(verbosity, logging.WARNING)

    logging.basicConfig(
        stream=sys.stderr,
        level=level,
        format="%(levelname)s [%(name)s] %(message)s",
        force=True,
    )


def main(argv: Sequence[str] | None = None) -> int:
    """Executa a aplicação.

    Args:
        argv: argumentos de linha de comandos sem o nome do programa. Quando
            ``None``, são usados ``sys.argv[1:]``.

    Returns:
        Código de saída do processo (``0`` em caso de sucesso).

    Raises:
        SystemExit: sem argumentos (ajuda, código ``0``), com ``--version`` ou
            ``--help`` (código ``0``) e com argumentos inválidos (código ``2``).
    """
    arguments = list(sys.argv[1:] if argv is None else argv)
    parser = build_parser()

    if not arguments:
        # Sem argumentos a aplicação apresenta a ajuda e termina com sucesso.
        parser.print_help(file=sys.stdout)
        raise SystemExit(EXIT_OK)

    args = parser.parse_args(arguments)
    configure_logging(args.verbose)

    LOGGER.debug("Argumentos recebidos: %s", arguments)
    LOGGER.info("Aplicação %s inicializada (verbosidade=%d).", APP_NAME, args.verbose)
    LOGGER.debug("Esqueleto sem funcionalidades de negócio implementadas.")
    return EXIT_OK
