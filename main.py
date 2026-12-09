"""Ponto de entrada da calculadora de consola.

Uso:

    python main.py

A aplicação usa apenas a entrada e a saída padrão: não requer base de dados,
rede nem autenticação.
"""

from __future__ import annotations

import sys

from calculator.console import SystemConsole
from calculator.menu import ConsoleCalculator


def main() -> int:
    """Arranca a calculadora e devolve o código de saída do processo."""
    return ConsoleCalculator(SystemConsole()).run()


if __name__ == "__main__":
    sys.exit(main())
