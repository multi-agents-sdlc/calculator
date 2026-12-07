"""Configuração de logging da aplicação, controlada por ambiente.

O nível efectivo é lido da variável de ambiente ``APP_LOG_LEVEL``. Valores
inválidos nunca interrompem a execução: é emitido um aviso e o nível recai em
``INFO``. As mensagens são escritas em ``stderr`` com timestamp, nível e nome
do logger.
"""

from __future__ import annotations

import logging
import os
import sys
from typing import Mapping, TextIO

__all__ = [
    "DATE_FORMAT",
    "DEFAULT_LOG_LEVEL",
    "ENV_LOG_LEVEL",
    "LOG_FORMAT",
    "LOGGER_NAME",
    "configure_logging",
    "parse_log_level",
]

#: Variável de ambiente que define o nível de log.
ENV_LOG_LEVEL = "APP_LOG_LEVEL"

#: Nível aplicado quando a variável está ausente, vazia ou inválida.
DEFAULT_LOG_LEVEL = "INFO"

#: Logger raiz da aplicação; todos os módulos derivam dele.
LOGGER_NAME = "app"

#: Formato exigido: timestamp, nível, nome do logger e mensagem.
LOG_FORMAT = "%(asctime)s %(levelname)s %(name)s: %(message)s"

#: Formato do timestamp (data e hora local, legível e ordenável).
DATE_FORMAT = "%Y-%m-%d %H:%M:%S"

_DEFAULT_LEVEL_VALUE: int = logging.INFO


def _resolve_level_name(candidate: str) -> int | None:
    """Resolve um nível a partir de nome (``DEBUG``) ou valor numérico (``10``)."""
    level = logging.getLevelName(candidate)
    if isinstance(level, int):
        return level

    if candidate.isdigit():
        numeric = int(candidate)
        if 0 <= numeric <= logging.CRITICAL:
            return numeric

    return None


def parse_log_level(raw: str | None) -> tuple[int, str | None]:
    """Traduz o valor bruto de ``APP_LOG_LEVEL`` num nível de logging.

    Args:
        raw: valor lido do ambiente (pode ser ``None``).

    Returns:
        Tuplo ``(nível, valor_inválido)``. ``valor_inválido`` é ``None`` quando
        o valor foi aceite; caso contrário contém o valor rejeitado para que o
        chamador possa avisar sem falhar.
    """
    if raw is None:
        return _DEFAULT_LEVEL_VALUE, None

    candidate = raw.strip()
    if not candidate:
        return _DEFAULT_LEVEL_VALUE, None

    level = _resolve_level_name(candidate.upper())
    if level is not None:
        return level, None

    return _DEFAULT_LEVEL_VALUE, candidate


def configure_logging(
    environ: Mapping[str, str] | None = None,
    stream: TextIO | None = None,
) -> logging.Logger:
    """Configura o logger da aplicação e devolve-o.

    A função é idempotente: handlers previamente instalados no logger da
    aplicação são removidos antes de instalar o novo, evitando mensagens
    duplicadas quando é chamada mais de uma vez (testes, reentrância).

    Args:
        environ: mapping de ambiente a usar; por omissão ``os.environ``.
        stream: destino das mensagens; por omissão ``sys.stderr``.

    Returns:
        O ``logging.Logger`` configurado, com nível e handler prontos a usar.
    """
    env = os.environ if environ is None else environ
    output = sys.stderr if stream is None else stream

    level, invalid_value = parse_log_level(env.get(ENV_LOG_LEVEL))

    logger = logging.getLogger(LOGGER_NAME)
    for handler in list(logger.handlers):
        logger.removeHandler(handler)
        handler.close()

    handler = logging.StreamHandler(output)
    handler.setLevel(level)
    handler.setFormatter(logging.Formatter(LOG_FORMAT, datefmt=DATE_FORMAT))

    logger.addHandler(handler)
    logger.setLevel(level)
    # O logger da aplicação é a raiz da árvore: não duplicar no root logger.
    logger.propagate = False

    if invalid_value is not None:
        logger.warning(
            "Valor inválido em %s: %r. A usar o nível %s.",
            ENV_LOG_LEVEL,
            invalid_value,
            logging.getLevelName(level),
        )

    return logger
