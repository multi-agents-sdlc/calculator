"""Configuração de logging da aplicação.

O nível de log é resolvido a partir da variável de ambiente ``APP_LOG_LEVEL``.
As mensagens são escritas em stderr com timestamp, nível e nome do logger.
Valores inválidos originam um aviso e recaem em ``INFO``, sem interromper a
execução.
"""

from __future__ import annotations

import logging
import os
import sys
from typing import TextIO

ENV_LOG_LEVEL = "APP_LOG_LEVEL"
DEFAULT_LOG_LEVEL = logging.INFO
DEFAULT_LOG_LEVEL_NAME = "INFO"
LOG_FORMAT = "%(asctime)s %(levelname)s %(name)s: %(message)s"
LOGGER_NAME = "app"

_CONFIG_LOGGER = logging.getLogger(f"{LOGGER_NAME}.config")


def parse_log_level(raw: str | None) -> int | None:
    """Converte ``raw`` num nível de logging, ou ``None`` se não for válido."""
    if raw is None:
        return None
    candidate = raw.strip().upper()
    if not candidate:
        return None
    return logging.getLevelNamesMapping().get(candidate)


def resolve_log_level(raw: str | None = None) -> tuple[int, str | None]:
    """Resolve o nível efetivo a aplicar.

    Devolve um par ``(nível, valor_inválido)``, onde ``valor_inválido`` é o valor
    recebido quando o mesmo não corresponde a nenhum nível conhecido.
    """
    env_value = os.environ.get(ENV_LOG_LEVEL) if raw is None else raw

    level = parse_log_level(env_value)
    if level is not None:
        return level, None

    if env_value is None or not env_value.strip():
        return DEFAULT_LOG_LEVEL, None

    return DEFAULT_LOG_LEVEL, env_value


def configure_logging(raw_level: str | None = None, *, stream: TextIO | None = None) -> int:
    """Configura o logger ``app`` e devolve o nível efetivamente aplicado."""
    level, invalid_value = resolve_log_level(raw_level)

    logger = logging.getLogger(LOGGER_NAME)
    for handler in list(logger.handlers):
        logger.removeHandler(handler)
        handler.close()

    handler = logging.StreamHandler(sys.stderr if stream is None else stream)
    handler.setFormatter(logging.Formatter(LOG_FORMAT))
    logger.addHandler(handler)
    logger.setLevel(level)
    logger.propagate = False

    if invalid_value is not None:
        _CONFIG_LOGGER.warning(
            "Valor inválido em %s: %r. A usar %s.",
            ENV_LOG_LEVEL,
            invalid_value,
            DEFAULT_LOG_LEVEL_NAME,
        )

    return level
