"""Calculadora de linha de comandos (Python 3.10+).

O pacote expõe :func:`calc.cli.main` como ponto de entrada. Execução:

- ``python -m calc`` — modo interativo (prompt);
- ``python -m calc <operação> <operando1> <operando2>`` — modo não interativo.
"""

from __future__ import annotations

from .cli import main

__all__ = ["main"]
__version__ = "0.1.0"
