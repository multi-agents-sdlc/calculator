"""Pacote da aplicação de consola.

A versão é lida dos metadados da distribuição (a fonte de verdade é o
``pyproject.toml``), com um valor de recurso para execuções a partir do código
fonte sem instalação prévia (por exemplo ``PYTHONPATH=src python -m app``).
"""

from __future__ import annotations

from importlib import metadata

DISTRIBUTION_NAME = "app"
_FALLBACK_VERSION = "0.1.0"


def get_version() -> str:
    """Devolve a versão instalada do pacote, com recurso ao valor por omissão."""
    try:
        return metadata.version(DISTRIBUTION_NAME)
    except metadata.PackageNotFoundError:  # pragma: no cover - depende do ambiente
        return _FALLBACK_VERSION


__version__ = get_version()

__all__ = ["DISTRIBUTION_NAME", "__version__", "get_version"]
