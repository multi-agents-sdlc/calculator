"""Configuração de logging da aplicação de consola.

Os diagnósticos são escritos em ``stderr`` para nunca se misturarem com a saída
normal do programa (``stdout``).
"""

from __future__ import annotations

import logging
import sys
from typing import TextIO

LOGGER_NAME = "calculator"
LOG_FORMAT = "%(asctime)s %(levelname)-8s %(name)s: %(message)s"
DATE_FORMAT = "%Y-%m-%dT%H:%M:%S%z"

_VERBOSITY_LEVELS: dict[int, int] = {
    0: logging.WARNING,
    1: logging.INFO,
    2: logging.DEBUG,
}
MAX_VERBOSITY = max(_VERBOSITY_LEVELS)


def level_for_verbosity(verbosity: int) -> int:
    """Traduz a contagem de ``-v`` num nível de logging."""
    return _VERBOSITY_LEVELS[min(max(verbosity, 0), MAX_VERBOSITY)]


def configure_logging(verbosity: int = 0, *, stream: TextIO | None = None) -> logging.Logger:
    """Configura o logger do pacote e devolve-o.

    A configuração é idempotente: cada chamada substitui o handler anterior, pelo
    que a aplicação pode ser invocada várias vezes no mesmo processo (testes).
    """
    level = level_for_verbosity(verbosity)
    logger = logging.getLogger(LOGGER_NAME)
    logger.setLevel(level)
    logger.propagate = False

    for handler in list(logger.handlers):
        logger.removeHandler(handler)
        handler.close()

    handler = logging.StreamHandler(stream if stream is not None else sys.stderr)
    handler.setLevel(level)
    handler.setFormatter(logging.Formatter(LOG_FORMAT, DATE_FORMAT))
    logger.addHandler(handler)

    logger.debug("Logging configurado com nível %s", logging.getLevelName(level))
    return logger
