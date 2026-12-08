"""Esqueleto executável de aplicação de consola.

O pacote expõe a versão declarada nos metadados de distribuição, usada pelo
ponto de entrada CLI em ``--version``.
"""

from __future__ import annotations

from importlib.metadata import PackageNotFoundError, version

DISTRIBUTION_NAME = "app"

try:
    __version__ = version(DISTRIBUTION_NAME)
except PackageNotFoundError:  # pragma: no cover - apenas em execução sem instalação
    __version__ = "0.0.0+unknown"

__all__ = ["DISTRIBUTION_NAME", "__version__"]
