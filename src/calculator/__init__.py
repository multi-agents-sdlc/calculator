"""Aplicação de consola Calculator.

O pacote expõe operações aritméticas simples (:mod:`calculator.core`) e uma
interface de linha de comandos (:mod:`calculator.cli`) registada como script de
consola em ``[project.scripts]``.
"""

from __future__ import annotations

from importlib.metadata import PackageNotFoundError, version

try:  # pragma: no cover - depende do ambiente de instalação
    __version__ = version("calculator")
except PackageNotFoundError:  # pragma: no cover - execução a partir do código-fonte
    __version__ = "0.1.0"

__all__ = ["__version__"]
