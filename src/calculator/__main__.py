"""Ponto de entrada da aplicação.

Cobre os dois modos de invocação suportados:

* ``calculator`` — script de consola registado em ``[project.scripts]``;
* ``python -m calculator`` — execução do módulo.
"""

from __future__ import annotations

import sys
from collections.abc import Sequence

from calculator.cli import main as _main


def main(argv: Sequence[str] | None = None) -> int:
    """Invoca a CLI e devolve o código de saída do processo."""
    return _main(argv)


if __name__ == "__main__":
    sys.exit(main())
