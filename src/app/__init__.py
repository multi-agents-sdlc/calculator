"""Pacote da aplicação de consola."""

from __future__ import annotations

from importlib import metadata

DISTRIBUTION_NAME = "calculator"
_FALLBACK_VERSION = "0.0.0+unknown"


def get_version() -> str:
    """Devolve a versão declarada nos metadados da distribuição.

    Quando o pacote ainda não está instalado (por exemplo, a executar apenas a
    partir do código-fonte), devolve um marcador explícito em vez de falhar.
    """
    try:
        return metadata.version(DISTRIBUTION_NAME)
    except metadata.PackageNotFoundError:
        return _FALLBACK_VERSION


__version__ = get_version()

__all__ = ["DISTRIBUTION_NAME", "__version__", "get_version"]
