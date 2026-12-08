"""Configuração de logging base, controlada por variável de ambiente.

O nível efectivo é lido de ``APP_LOG_LEVEL``. Valores ausentes, vazios ou
desconhecidos recaem em ``INFO`` sem interromper a execução; quando o valor é
inválido é registado um aviso. Todas as mensagens são escritas em ``stderr``
com timestamp, nível e nome do logger.
"""

from __future__ import annotations

import logging
import os
import sys
from collections.abc import Mapping
from typing import TextIO

ENV_LOG_LEVEL = "APP_LOG_LEVEL"
DEFAULT_LEVEL = logging.INFO
LOG_FORMAT = "%(asctime)s %(levelname)s %(name)s %(message)s"
DATE_FORMAT = "%Y-%m-%dT%H:%M:%S%z"


def level_from_env(env: Mapping[str, str]) -> tuple[int, str | None]:
    """Resolve o nível de logging a partir do ambiente.

    Devolve o nível efectivo e, quando ``APP_LOG_LEVEL`` tem um valor inválido,
    também a mensagem de aviso correspondente.
    """
    raw = env.get(ENV_LOG_LEVEL)
    if raw is None or not raw.strip():
        return DEFAULT_LEVEL, None

    level = logging.getLevelName(raw.strip().upper())
    if isinstance(level, int):
        return level, None

    warning = (
        f"Valor inválido para {ENV_LOG_LEVEL}={raw!r}; "
        f"a usar {logging.getLevelName(DEFAULT_LEVEL)}."
    )
    return DEFAULT_LEVEL, warning


def configure_logging(
    env: Mapping[str, str] | None = None,
    stream: TextIO | None = None,
) -> int:
    """Configura o logger raiz e devolve o nível efectivo aplicado."""
    source = os.environ if env is None else env
    target = sys.stderr if stream is None else stream
    level, warning = level_from_env(source)

    handler = logging.StreamHandler(target)
    handler.setFormatter(logging.Formatter(LOG_FORMAT, datefmt=DATE_FORMAT))

    root = logging.getLogger()
    for existing in list(root.handlers):
        root.removeHandler(existing)
    root.addHandler(handler)
    root.setLevel(level)

    if warning is not None:
        logging.getLogger(__name__).warning(warning)

    return level
