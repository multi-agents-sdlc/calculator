"""Configuração de testes.

Garante que a raiz do repositório está no ``sys.path`` para que os testes
possam importar o pacote ``calculator`` a partir de qualquer diretório.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import List

import pytest

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


class FakeConsole:
    """Consola em memória, com entrada pré-carregada e saída observável."""

    def __init__(self, lines: "List[str] | tuple[str, ...]" = ()) -> None:
        self._lines = list(lines)
        self.output: List[str] = []
        self.prompts: List[str] = []

    def feed(self, *lines: str) -> None:
        self._lines.extend(lines)

    def read_line(self, prompt: str) -> str:
        self.prompts.append(prompt)
        if not self._lines:
            raise EOFError("entrada padrão terminou")
        return self._lines.pop(0)

    def write_line(self, message: str = "") -> None:
        self.output.append(message)


@pytest.fixture
def make_console():
    """Fábrica de consolas falsas: ``make_console("1", "2", "3", "5")``."""

    def _make(*lines: str) -> FakeConsole:
        return FakeConsole(lines)

    return _make
