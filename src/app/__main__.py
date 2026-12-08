"""Permite executar a aplicação com ``python -m app``.

Delega em :func:`app.cli.main` e propaga o código de saída devolvido, mantendo
o comportamento idêntico ao do comando de consola instalado.
"""

from __future__ import annotations

from app.cli import main

if __name__ == "__main__":  # pragma: no cover - coberto por testes de subprocesso
    raise SystemExit(main())
