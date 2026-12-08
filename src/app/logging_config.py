"""Configuração base de logging da aplicação.

O nível é resolvido, por ordem de precedência, a partir de:

1. valor explícito passado pelo chamador (ex.: opção ``--log-level``);
2. variável de ambiente ``APP_LOG_LEVEL``;
3. valor por omissão ``INFO``.

Um valor inválido nunca interrompe a execução: é registado um aviso e o nível
efetivo recai em ``INFO``.
"""

from __future__ import annotations

import logging
import os
import sys
from typing import TextIO

#: Variável de ambiente que define o nível de logging.
LOG_LEVEL_ENV_VAR = "APP_LOG_LEVEL"

#: Nível usado quando não há configuração válida.
DEFAULT_LOG_LEVEL = "INFO"

#: Formato das mensagens: timestamp, nível e nome do logger.
LOG_FORMAT = "%(asctime)s %(levelname)s %(name)s %(message)s"

#: Formato do timestamp (ISO 8601, sem microssegundos).
DATE_FORMAT = "%Y-%m-%dT%H:%M:%S%z"

_DEFAULT_LEVEL_VALUE = logging.INFO


def resolve_log_level(raw_level: str | None = None) -> tuple[int, str | None]:
    """Resolve o nível de logging a aplicar.

    Args:
        raw_level: Valor explícito a usar. Quando ``None``, é lida a variável
            de ambiente ``APP_LOG_LEVEL``.

    Returns:
        Tuplo ``(nível, valor_inválido)``. ``valor_inválido`` é ``None`` quando
        a configuração é válida e, caso contrário, o valor rejeitado.
    """
    value = raw_level if raw_level is not None else os.environ.get(LOG_LEVEL_ENV_VAR)
    if value is None:
        return _DEFAULT_LEVEL_VALUE, None

    candidate = value.strip()
    if not candidate:
        return _DEFAULT_LEVEL_VALUE, None

    level = logging.getLevelName(candidate.upper())
    if isinstance(level, int):
        return level, None

    return _DEFAULT_LEVEL_VALUE, value


def configure_logging(raw_level: str | None = None, *, stream: TextIO | None = None) -> int:
    """Configura o logger raiz e devolve o nível efetivo aplicado.

    Os handlers previamente instalados no logger raiz são removidos para que a
    configuração seja determinística e idempotente.

    Args:
        raw_level: Nível explícito. ``None`` lê ``APP_LOG_LEVEL``.
        stream: Destino das mensagens. Por omissão ``sys.stderr``.

    Returns:
        O nível efetivo (constante de :mod:`logging`).
    """
    level, invalid_value = resolve_log_level(raw_level)

    handler = logging.StreamHandler(stream if stream is not None else sys.stderr)
    handler.setFormatter(logging.Formatter(LOG_FORMAT, DATE_FORMAT))

    root = logging.getLogger()
    for existing in list(root.handlers):
        root.removeHandler(existing)
        existing.close()
    root.addHandler(handler)
    root.setLevel(level)

    if invalid_value is not None:
        logging.getLogger(__name__).warning(
            "Valor inválido para %s: %r. A usar %s.",
            LOG_LEVEL_ENV_VAR,
            invalid_value,
            logging.getLevelName(level),
        )

    return level
