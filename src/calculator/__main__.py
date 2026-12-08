"""Ponto de entrada executável da aplicação de consola.

:func:`main` é o contrato público do processo: recebe os argumentos já separados
(``argv`` sem o nome do programa), configura o *logging* e devolve o código de
saída em vez de terminar abruptamente. É usado em dois caminhos equivalentes:

* script de consola ``calculator`` declarado em ``pyproject.toml``;
* execução de módulo via ``python -m calculator``.

Não contém lógica de negócio: qualquer funcionalidade futura deve ser adicionada
num módulo próprio e chamada a partir daqui.
"""

from __future__ import annotations

import argparse
import logging
import sys

from calculator import __version__

__all__ = ["build_parser", "configure_logging", "main", "resolve_log_level"]

PROG = "calculator"
DESCRIPTION = "Aplicação de consola Calculator: ponto de entrada sem lógica de negócio."
LOGGER_NAME = "calculator"

EXIT_OK = 0
EXIT_USAGE = 2

_LOG_FORMAT = "%(levelname)s %(name)s: %(message)s"


def build_parser() -> argparse.ArgumentParser:
    """Cria o parser de argumentos da aplicação.

    O parser é exposto separadamente para que testes e código de arranque possam
    reutilizar o contrato de argumentos sem executar o programa.
    """
    parser = argparse.ArgumentParser(
        prog=PROG,
        description=DESCRIPTION,
        formatter_class=argparse.ArgumentDefaultsHelpFormatter,
    )
    parser.add_argument(
        "--version",
        action="version",
        version=f"%(prog)s {__version__}",
        help="mostra a versão da aplicação e termina.",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="count",
        default=0,
        help="aumenta a verbosidade do diagnóstico (-v: INFO, -vv: DEBUG).",
    )
    parser.add_argument(
        "-q",
        "--quiet",
        action="store_true",
        help="reduz o diagnóstico ao mínimo, sobrepondo-se a --verbose.",
    )
    return parser


def resolve_log_level(verbosity: int, quiet: bool = False) -> int:
    """Traduz as opções de CLI num nível de ``logging``."""
    if quiet:
        return logging.ERROR
    if verbosity <= 0:
        return logging.WARNING
    if verbosity == 1:
        return logging.INFO
    return logging.DEBUG


def configure_logging(verbosity: int = 0, quiet: bool = False) -> logging.Logger:
    """Configura o logger da aplicação e devolve-o.

    O diagnóstico é escrito exclusivamente em ``stderr`` para nunca se misturar
    com a saída normal do programa. Chamar esta função mais do que uma vez é
    seguro: os handlers anteriores são substituídos.
    """
    level = resolve_log_level(verbosity, quiet)

    logger = logging.getLogger(LOGGER_NAME)
    for handler in list(logger.handlers):
        logger.removeHandler(handler)
        handler.close()

    handler = logging.StreamHandler(sys.stderr)
    handler.setLevel(level)
    handler.setFormatter(logging.Formatter(_LOG_FORMAT))

    logger.addHandler(handler)
    logger.setLevel(level)
    logger.propagate = False
    return logger


def _exit_code(error: SystemExit) -> int:
    """Converte o ``SystemExit`` levantado pelo ``argparse`` num código de saída."""
    code = error.code
    if code is None:
        return EXIT_OK
    if isinstance(code, int):
        return code
    return EXIT_USAGE


def main(argv: list[str] | None = None) -> int:
    """Executa a aplicação de consola e devolve o código de saída.

    :param argv: argumentos sem o nome do programa; ``None`` usa ``sys.argv[1:]``.
    :returns: ``0`` em execução normal (incluindo ``--help`` e ``--version``) e
        ``2`` em erro de utilização, seguindo o comportamento por omissão do
        ``argparse``.
    """
    parser = build_parser()
    arguments: list[str] = list(sys.argv[1:]) if argv is None else list(argv)

    if not arguments:
        parser.print_help()
        return EXIT_OK

    try:
        args = parser.parse_args(arguments)
    except SystemExit as error:
        # O argparse trata da mensagem (stdout em --help, stderr em erro) e
        # sinaliza o fim do processo; aqui apenas normaliza-se o código de saída
        # para que main() nunca propague uma exceção não tratada.
        return _exit_code(error)

    logger = configure_logging(verbosity=args.verbose, quiet=args.quiet)
    logger.debug("argumentos analisados: %s", vars(args))
    logger.info("aplicação iniciada sem lógica de negócio implementada")
    return EXIT_OK


if __name__ == "__main__":
    sys.exit(main())
