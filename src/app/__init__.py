"""Pacote da aplicação de consola ``app``.

Este módulo define apenas a identidade do pacote. O ponto de entrada CLI
(``app.__main__`` e ``[project.scripts]``) é adicionado na task de
implementação do CLI.
"""

from __future__ import annotations

from importlib.metadata import PackageNotFoundError, version

_DISTRIBUTION_NAME = "calculator"
_VERSION_FALLBACK = "0.1.0"

try:
    __version__ = version(_DISTRIBUTION_NAME)
except PackageNotFoundError:  # pragma: no cover - pacote não instalado (ex.: só PYTHONPATH)
    __version__ = _VERSION_FALLBACK

__all__ = ["__version__"]
