"""Pacote ``app``: esqueleto executável de uma aplicação de consola."""

from __future__ import annotations

__all__ = ["__version__"]

#: Versão do pacote, em formato semver. Fonte única de verdade — é lida pelo
#: ``pyproject.toml`` (metadados da distribuição) via ``setuptools.dynamic``.
__version__ = "0.1.0"
