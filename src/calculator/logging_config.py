"""Configuracao de logging da aplicacao de consola.

Regras do modulo:

* stdout fica reservado para output funcional do programa;
* mensagens de diagnostico sao sempre escritas em stderr;
* o nivel por omissao e ``INFO`` e so sobe para ``DEBUG`` quando ``--verbose``
  e pedido.
"""

from __future__ import annotations

import logging
import sys
from typing import TextIO

from calculator import APP_NAME

#: Nome do logger raiz da aplicacao (todos os loggers filhos derivam dele).
ROOT_LOGGER_NAME = APP_NAME

#: Formato de log com timestamp, nivel e nome do logger.
LOG_FORMAT = "%(asctime)s %(levelname)s %(name)s %(message)s"

#: Formato do timestamp (ISO-8601, com fuso quando disponivel).
LOG_DATE_FORMAT = "%Y-%m-%dT%H:%M:%S%z"

DEFAULT_LEVEL = logging.INFO
VERBOSE_LEVEL = logging.DEBUG

# Marcador usado para reconhecer os handlers instalados por este modulo e
# substitui-los em chamadas repetidas (testes, execucoes em processo).
_HANDLER_MARKER = "_calculator_logging_handler"


def configure_logging(verbose: bool = False, stream: TextIO | None = None) -> logging.Logger:
    """Configura o logging da aplicacao e devolve o logger raiz.

    Args:
        verbose: quando verdadeiro o nivel minimo passa a ser ``DEBUG``.
        stream: destino das mensagens de diagnostico. Por omissao ``sys.stderr``,
            de forma a nao contaminar o stdout reservado ao output funcional.

    Returns:
        O logger raiz da aplicacao (``calculator``), com um unico handler
        configurado. A chamada e idempotente.
    """
    level = VERBOSE_LEVEL if verbose else DEFAULT_LEVEL
    logger = logging.getLogger(ROOT_LOGGER_NAME)
    logger.setLevel(level)
    # Os handlers do root do interpretador duplicariam as linhas de log.
    logger.propagate = False

    for handler in list(logger.handlers):
        if getattr(handler, _HANDLER_MARKER, False):
            logger.removeHandler(handler)
            handler.close()

    handler = logging.StreamHandler(sys.stderr if stream is None else stream)
    handler.setLevel(level)
    handler.setFormatter(logging.Formatter(LOG_FORMAT, LOG_DATE_FORMAT))
    setattr(handler, _HANDLER_MARKER, True)
    logger.addHandler(handler)

    return logger


def get_logger(name: str | None = None) -> logging.Logger:
    """Devolve um logger filho do logger raiz da aplicacao.

    Args:
        name: sufixo do logger (ex.: ``"cli"``). Sem nome devolve o logger raiz.
    """
    if not name:
        return logging.getLogger(ROOT_LOGGER_NAME)
    return logging.getLogger(f"{ROOT_LOGGER_NAME}.{name}")
