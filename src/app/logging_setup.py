"""Configuração base de logging para a aplicação de consola.

Os diagnósticos vão para ``stderr`` para que o resultado útil do comando fique
em ``stdout`` e possa ser redirecionado sem apanhar registos de log.
"""

from __future__ import annotations

import logging
import sys
from typing import Final

LOGGER_NAME: Final = "app"
LOG_FORMAT: Final = "%(asctime)s %(levelname)s %(name)s - %(message)s"
LOG_DATE_FORMAT: Final = "%Y-%m-%dT%H:%M:%S%z"
DEFAULT_LEVEL: Final = logging.INFO

# Marca os handlers geridos por esta aplicação: permite substituí-los em
# chamadas repetidas sem remover handlers de terceiros (pytest, host, etc.).
_HANDLER_MARKER: Final = "_app_console_handler"


def configure_logging(level: int = DEFAULT_LEVEL) -> logging.Logger:
    """Configura o logger raiz para escrever em ``stderr``.

    O formato inclui timestamp, nível e nome do logger. A função é idempotente:
    chamadas repetidas substituem o handler gerido por esta aplicação em vez de
    acumularem handlers duplicados (cada mensagem é impressa uma única vez).

    Devolve o logger raiz configurado.
    """
    root = logging.getLogger()

    for existing in list(root.handlers):
        if is_app_handler(existing):
            root.removeHandler(existing)
            existing.close()

    handler = logging.StreamHandler(stream=sys.stderr)
    handler.setFormatter(logging.Formatter(LOG_FORMAT, datefmt=LOG_DATE_FORMAT))
    setattr(handler, _HANDLER_MARKER, True)

    root.addHandler(handler)
    root.setLevel(level)
    return root


def is_app_handler(handler: logging.Handler) -> bool:
    """Indica se o handler foi instalado por :func:`configure_logging`."""
    return bool(getattr(handler, _HANDLER_MARKER, False))


def get_logger(suffix: str | None = None) -> logging.Logger:
    """Devolve o logger da aplicação, opcionalmente com um sufixo hierárquico."""
    if not suffix:
        return logging.getLogger(LOGGER_NAME)
    if suffix == LOGGER_NAME or suffix.startswith(f"{LOGGER_NAME}."):
        return logging.getLogger(suffix)
    return logging.getLogger(f"{LOGGER_NAME}.{suffix}")


__all__ = [
    "DEFAULT_LEVEL",
    "LOGGER_NAME",
    "LOG_DATE_FORMAT",
    "LOG_FORMAT",
    "configure_logging",
    "get_logger",
    "is_app_handler",
]
