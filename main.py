"""Ponto de entrada da calculadora de consola.

Invocação documentada::

    python3 main.py

Este ficheiro apenas arranca a aplicação e delega na CLI
(:mod:`calculator.cli`). Não contém lógica de cálculo nem de parsing.
"""

from __future__ import annotations

import sys

from calculator.cli import run


if __name__ == "__main__":
    sys.exit(run())
