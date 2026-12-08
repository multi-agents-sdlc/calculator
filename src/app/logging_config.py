"""Configuração de logging transversal da aplicação.

Regras:

* O nível é lido de ``APP_LOG_LEVEL`` (ou passado explicitamente pela CLI,
  que tem precedência).
* Aceita nomes de nível do módulo :mod:`logging` (``DEBUG``, ``INFO``, ...,
  incluindo ``WARN``/``FATAL``) sem distinção de maiúsculas/minúsculas e
  também valores numéricos entre ``NOTSET`` (0) e ``CRITICAL`` (50).
* Um valor inválido nunca interrompe a execução: é registado um aviso e o
  nível efetivo recai em ``INFO``.
* Todas as mensagens são escritas em ``stderr`` com timestamp, nível e nome
  do logger.
"""

from __future__ import annotations

import logging
import os
import sys
from collections.abc import Mapping
from typing import Final, TextIO

LOG_LEVEL_ENV_VAR: Final = "APP_LOG_LEVEL"
"""Variável de ambiente que define o nível de logging."""

DEFAULT_LOG_LEVEL: Final = logging.INFO
"""Nível efetivo usado quando nada é configurado ou o valor é inválido."""

LOG_FORMAT: Final = "%(asctime)s [%(levelname)s] %(name)s: %(message)s"
"""Formato das mensagens: timestamp, nível e nome do logger."""

APP_LOGGER_NAME: Final = "app"
"""Logger raiz da aplicação; os restantes loggers ficam seus descendentes."""

_HANDLER_MARKER: Final = "_app_console_handler"

__all__ = [
    "APP_LOGGER_NAME",
    "DEFAULT_LOG_LEVEL",
    "LOG_FORMAT",
    "LOG_LEVEL_ENV_VAR",
    "configure_logging",
    "resolve_log_level",
]


def _is_supported_level(value: int) -> bool:
    """Indica se ``value`` é um nível numérico aceite pelo :mod:`logging`."""
    return logging.NOTSET <= value <= logging.CRITICAL


def resolve_log_level(
    level: str | int | None = None,
    *,
    environ: Mapping[str, str] | None = None,
) -> tuple[int, str | None]:
    """Resolve o nível efetivo de logging.

    Args:
        level: Nível explícito (nome ou número). Quando ``None``, é lida a
            variável de ambiente :data:`LOG_LEVEL_ENV_VAR`.
        environ: Mapa de variáveis de ambiente a usar nas leituras. Por
            omissão usa :data:`os.environ`; útil para testes determinísticos.

    Returns:
        Tuplo ``(nível_efetivo, valor_inválido)``. ``valor_inválido`` é
        ``None`` quando não houve problema e, caso contrário, contém o valor
        rejeitado (para ser registado num aviso pelo chamador).
    """
    source: Mapping[str, str] = os.environ if environ is None else environ
    raw = level if level is not None else source.get(LOG_LEVEL_ENV_VAR)

    if raw is None:
        return DEFAULT_LOG_LEVEL, None

    if isinstance(raw, bool):  # bool é subclasse de int; não é um nível válido
        return DEFAULT_LOG_LEVEL, str(raw)

    if isinstance(raw, int):
        if _is_supported_level(raw):
            return raw, None
        return DEFAULT_LOG_LEVEL, str(raw)

    candidate = str(raw).strip()
    if not candidate:
        # Variável definida mas vazia equivale a "não definida".
        return DEFAULT_LOG_LEVEL, None

    named = logging.getLevelNamesMapping().get(candidate.upper())
    if named is not None:
        return named, None

    if candidate.isdigit():
        numeric = int(candidate)
        if _is_supported_level(numeric):
            return numeric, None

    return DEFAULT_LOG_LEVEL, candidate


def _get_or_create_handler(stream: TextIO | None) -> logging.Handler:
    """Devolve o handler de consola da aplicação, criando-o se necessário.

    O handler é marcado para que chamadas sucessivas a :func:`configure_logging`
    o reutilizem em vez de acumularem handlers duplicados.
    """
    root = logging.getLogger()
    target_stream = sys.stderr if stream is None else stream

    handler: logging.Handler | None = None
    for existing in list(root.handlers):
        if not getattr(existing, _HANDLER_MARKER, False):
            continue
        if handler is None:
            handler = existing
        else:
            root.removeHandler(existing)

    if handler is None:
        console = logging.StreamHandler(target_stream)
        console.setFormatter(logging.Formatter(LOG_FORMAT))
        setattr(console, _HANDLER_MARKER, True)
        root.addHandler(console)
        return console

    if getattr(handler, "stream", None) is not target_stream:
        handler.setStream(target_stream)
    return handler


def configure_logging(
    level: str | int | None = None,
    *,
    environ: Mapping[str, str] | None = None,
    stream: TextIO | None = None,
) -> logging.Logger:
    """Configura o logging da aplicação e devolve o logger raiz da app.

    Args:
        level: Nível explícito (nome ou número); tem precedência sobre
            ``APP_LOG_LEVEL``.
        environ: Mapa de variáveis de ambiente a consultar.
        stream: Destino das mensagens. Por omissão ``sys.stderr``.

    Returns:
        O logger da aplicação, já configurado.
    """
    effective_level, invalid_value = resolve_log_level(level, environ=environ)

    _get_or_create_handler(stream)

    root = logging.getLogger()
    root.setLevel(effective_level)

    logger = logging.getLogger(APP_LOGGER_NAME)
    # O logger da app herda o nível do root para que o nível efetivo seja
    # sempre o resolvido aqui (evita configurações residuais de execuções
    # anteriores, por exemplo em testes).
    logger.setLevel(logging.NOTSET)

    if invalid_value is not None:
        logger.warning(
            "Valor inválido em %s (%r); a usar %s.",
            LOG_LEVEL_ENV_VAR,
            invalid_value,
            logging.getLevelName(effective_level),
        )

    logger.debug(
        "Logging configurado (nível efetivo=%s).",
        logging.getLevelName(effective_level),
    )
    return logger
