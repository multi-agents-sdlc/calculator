"""Calculadora aritmética de consola.

O pacote separa responsabilidades por módulo:

- ``calculator.cli``: ciclo de interação com o utilizador (I/O de terminal).
- ``calculator.parser``: transformação de texto em expressões estruturadas.
- ``calculator.operations``: operações aritméticas sobre números.

Apenas a biblioteca padrão do Python 3 é utilizada.
"""
from __future__ import annotations

__all__ = ["cli", "operations", "parser"]

__version__ = "0.1.0"
