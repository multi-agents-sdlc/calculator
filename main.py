"""Ponto de entrada da calculadora de consola.

Este ficheiro limita-se a arrancar a aplicação e a delegar no módulo da CLI
(``calculator.cli``). Não contém lógica de cálculo nem parsing de expressões.

Uso:
    python3 main.py
"""
from __future__ import annotations

import sys

from calculator.cli import run


def main() -> int:
    """Arranca a aplicação e devolve o código de saída do processo."""
    return run()


if __name__ == "__main__":
    sys.exit(main())
