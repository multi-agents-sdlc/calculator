"""Esqueleto executável da aplicação de consola.

Este pacote não contém lógica de negócio: expõe apenas a versão da aplicação
(lida dos metadados da distribuição instalada) para ser reutilizada pelo
ponto de entrada CLI e pelos testes.
"""

from __future__ import annotations

from importlib import metadata

__all__ = ["__version__"]

#: Nome usado na distribuição declarada em ``pyproject.toml``.
DISTRIBUTION_NAME = "app"

#: Versão de recurso usada quando o pacote ainda não está instalado
#: (por exemplo, a correr a partir de um checkout sem ``pip install -e .``).
_FALLBACK_VERSION = "0.1.0"


def _resolve_version() -> str:
    """Devolve a versão instalada nos metadados, ou o fallback local."""
    try:
        return metadata.version(DISTRIBUTION_NAME)
    except metadata.PackageNotFoundError:
        return _FALLBACK_VERSION


__version__ = _resolve_version()
