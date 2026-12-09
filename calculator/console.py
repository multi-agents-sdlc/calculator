"""Porta de entrada/saída e adaptador para a consola do sistema."""

from __future__ import annotations

from typing import Protocol


class ConsoleIO(Protocol):
    """Porta mínima de consola: ler uma linha e escrever uma linha."""

    def read_line(self, prompt: str) -> str:
        """Lê uma linha escrita pelo utilizador, mostrando ``prompt``."""
        ...

    def write_line(self, message: str = "") -> None:
        """Escreve uma linha de saída."""
        ...


class SystemConsole:
    """Adaptador sobre a entrada e saída padrão (``stdin``/``stdout``)."""

    def read_line(self, prompt: str) -> str:
        return input(prompt)

    def write_line(self, message: str = "") -> None:
        print(message)


__all__ = ["ConsoleIO", "SystemConsole"]
