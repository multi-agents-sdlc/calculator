"""Arranque alternativo da aplicação via ``python main.py``.

Equivalente a ``python -m calculadora``: ambos delegam em
``calculadora.main.main``.
"""

from __future__ import annotations

import sys

from calculadora.main import main

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
