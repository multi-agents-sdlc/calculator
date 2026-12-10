"""Calculadora aritmética de consola.

O pacote está dividido por responsabilidades:

- :mod:`calculator.parser` — transforma a expressão escrita pelo utilizador
  numa estrutura interpretável;
- :mod:`calculator.operations` — operações aritméticas suportadas;
- :mod:`calculator.cli` — ciclo interativo e apresentação de resultados.

Apenas a biblioteca padrão do Python 3 é utilizada.
"""

from __future__ import annotations

__all__ = ["cli", "operations", "parser"]

__version__ = "0.1.0"
