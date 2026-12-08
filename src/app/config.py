"""Configuração da aplicação lida a partir de variáveis de ambiente.

Este módulo concentra toda a leitura do ambiente para que o resto da aplicação
receba valores já validados. Não existem ficheiros de configuração nem
dependências externas: só ``os.environ`` e a biblioteca padrão.
"""

from __future__ import annotations

import logging
import os
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Final

ENV_LOG_LEVEL: Final = "APP_LOG_LEVEL"
DEFAULT_LOG_LEVEL_NAME: Final = "INFO"

_LOG_LEVELS: Final[dict[str, int]] = {
    "CRITICAL": logging.CRITICAL,
    "ERROR": logging.ERROR,
    "WARNING": logging.WARNING,
    "INFO": logging.INFO,
    "DEBUG": logging.DEBUG,
}


@dataclass(frozen=True, slots=True)
class Settings:
    """Configuração efetiva da aplicação.

    ``raw_log_level`` guarda o valor original do ambiente (``None`` quando a
    variável não está definida) e ``log_level_is_valid`` indica se esse valor
    foi aceite ou se o nível recaiu no valor por omissão.
    """

    log_level: int = logging.INFO
    log_level_name: str = DEFAULT_LOG_LEVEL_NAME
    raw_log_level: str | None = None
    log_level_is_valid: bool = True


def available_log_levels() -> tuple[str, ...]:
    """Nomes de nível de log aceites por ``APP_LOG_LEVEL``."""
    return tuple(_LOG_LEVELS)


def parse_log_level(raw_value: str | None) -> tuple[int, str, bool]:
    """Traduz o valor textual de ``APP_LOG_LEVEL`` num nível de ``logging``.

    Devolve ``(nivel, nome_canonico, e_valido)``. A comparação é insensível a
    maiúsculas e a espaços em volta. Valores ausentes ou desconhecidos recaem em
    ``INFO``; no segundo caso ``e_valido`` é ``False`` para que o chamador possa
    emitir o aviso correspondente já com o logging configurado.
    """
    if raw_value is None:
        return logging.INFO, DEFAULT_LOG_LEVEL_NAME, True

    candidate = raw_value.strip().upper()
    level = _LOG_LEVELS.get(candidate)
    if level is None:
        return logging.INFO, DEFAULT_LOG_LEVEL_NAME, False
    return level, candidate, True


def load_settings(env: Mapping[str, str] | None = None) -> Settings:
    """Constrói as configurações a partir do ambiente.

    ``env`` é injetável para testes; por omissão usa ``os.environ``. Esta função
    é pura (não escreve logs nem altera o ambiente) para poder ser chamada antes
    de o logging estar configurado.
    """
    source = os.environ if env is None else env
    raw_value = source.get(ENV_LOG_LEVEL)
    level, level_name, is_valid = parse_log_level(raw_value)
    return Settings(
        log_level=level,
        log_level_name=level_name,
        raw_log_level=raw_value,
        log_level_is_valid=is_valid,
    )


def describe_invalid_log_level(settings: Settings) -> str | None:
    """Mensagem de aviso para um nível inválido, ou ``None`` se for válido."""
    if settings.log_level_is_valid:
        return None
    return (
        f"Valor inválido para {ENV_LOG_LEVEL}: {settings.raw_log_level!r}; "
        f"a usar {settings.log_level_name}."
    )


__all__ = [
    "DEFAULT_LOG_LEVEL_NAME",
    "ENV_LOG_LEVEL",
    "Settings",
    "available_log_levels",
    "describe_invalid_log_level",
    "load_settings",
    "parse_log_level",
]
