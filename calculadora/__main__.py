"""Entrypoint de ``python -m calculadora``.

Delega exclusivamente em :func:`calculadora.cli.main`; não contém lógica de
cálculo nem de interação.
"""

from calculadora.cli import main

if __name__ == "__main__":
    raise SystemExit(main())
