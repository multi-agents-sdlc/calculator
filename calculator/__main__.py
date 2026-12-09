"""Permite executar a calculadora com ``python -m calculator``."""

import sys

from .console import run

if __name__ == "__main__":
    sys.exit(run())
