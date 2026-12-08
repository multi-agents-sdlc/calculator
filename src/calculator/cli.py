"""Ponto de entrada CLI da aplicacao de consola.

Contrato de saida:

* ``stdout`` -> output funcional (ajuda, informacao do programa);
* ``stderr`` -> mensagens de diagnostico (logging) e erros de utilizacao.

Codigos de saida: ``0`` sucesso, ``1`` erro inesperado, ``2`` erro de
utilizacao (detetado pelo ``argparse``).
"""

from __future__ import annotations

import argparse
import os
import platform
import sys
from collections.abc import Callable, Sequence

from calculator import APP_NAME, __version__
from calculator.logging_config import configure_logging, get_logger

APP_DESCRIPTION = (
    "Esqueleto da aplicacao de consola do projeto calculator. "
    "Reserva o stdout para output funcional e escreve os diagnosticos em stderr."
)

#: Quando definida com o valor ``1`` a excecao inesperada e logada com traceback.
#: Fica desligado por omissao para nao expor detalhes internos ao utilizador final.
DEBUG_TRACEBACK_ENV_VAR = "CALCULATOR_DEBUG_TRACEBACK"

EXIT_OK = 0
EXIT_UNEXPECTED_ERROR = 1
EXIT_USAGE_ERROR = 2

logger = get_logger("cli")


def _handle_info(_args: argparse.Namespace) -> int:
    """Escreve informacao sobre a aplicacao e o ambiente em stdout."""
    logger.debug("a recolher informacao do ambiente de execucao")
    print(f"{APP_NAME} {__version__}")
    print(f"Python: {platform.python_version()}")
    print(f"Plataforma: {platform.platform()}")
    logger.info("informacao da aplicacao apresentada em stdout")
    return EXIT_OK


def build_parser() -> argparse.ArgumentParser:
    """Constroi o parser de argumentos da aplicacao."""
    parser = argparse.ArgumentParser(
        prog=APP_NAME,
        description=APP_DESCRIPTION,
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
        help="ativa mensagens de diagnostico (nivel DEBUG) em stderr",
    )
    parser.add_argument(
        "--version",
        action="version",
        version=f"%(prog)s {__version__}",
        help="mostra a versao da aplicacao e termina",
    )

    subcommands = parser.add_subparsers(dest="command", metavar="comando", title="comandos")
    info_parser = subcommands.add_parser(
        "info",
        help="mostra informacao sobre a aplicacao e o ambiente",
        description="Escreve em stdout a versao da aplicacao e os dados do ambiente.",
    )
    info_parser.set_defaults(handler=_handle_info)

    return parser


def run(args: argparse.Namespace) -> int:
    """Executa o comando pedido e devolve o codigo de saida.

    Sem comando e apresentada a ajuda em stdout, terminando com codigo ``0``.
    """
    handler: Callable[[argparse.Namespace], int] | None = getattr(args, "handler", None)
    if handler is None:
        logger.debug("nenhum comando indicado; a apresentar a ajuda em stdout")
        print(build_parser().format_help(), end="", file=sys.stdout)
        return EXIT_OK
    return handler(args)


def _system_exit_code(code: object) -> int:
    """Normaliza o codigo de saida levantado pelo ``argparse``."""
    if code is None:
        return EXIT_OK
    if isinstance(code, int):
        return code
    return EXIT_UNEXPECTED_ERROR


def _report_unexpected_error(exc: BaseException) -> None:
    """Regista a excecao inesperada sem expor o traceback ao utilizador."""
    logger.error("erro inesperado: %s: %s", type(exc).__name__, exc)
    if os.environ.get(DEBUG_TRACEBACK_ENV_VAR) == "1":
        logger.error("detalhe de diagnostico do erro inesperado", exc_info=exc)


def main(argv: Sequence[str] | None = None) -> int:
    """Ponto de entrada da aplicacao.

    Args:
        argv: argumentos de linha de comando. Por omissao ``sys.argv[1:]``.

    Returns:
        Codigo de saida do processo.
    """
    parser = build_parser()
    try:
        args = parser.parse_args(argv)
    except SystemExit as exc:
        # --help/--version (0) e erros de utilizacao (2) sao tratados pelo argparse,
        # que ja escreve em stdout/stderr o texto adequado.
        return _system_exit_code(exc.code)

    configure_logging(verbose=bool(getattr(args, "verbose", False)))
    logger.debug("iniciar %s (verbose=%s)", APP_NAME, args.verbose)

    try:
        exit_code = run(args)
    except Exception as exc:  # noqa: BLE001 - fronteira do processo: nada escapa ao utilizador
        _report_unexpected_error(exc)
        return EXIT_UNEXPECTED_ERROR

    logger.debug("terminar %s com codigo de saida %s", APP_NAME, exit_code)
    return exit_code


def console_entry() -> None:
    """Entry point declarado em ``[project.scripts]``."""
    raise SystemExit(main())
