"""Calculadora de consola: núcleo de operações aritméticas.

O pacote expõe as funções puras em :mod:`calculadora.operacoes` e as exceções
de domínio em :mod:`calculadora.erros`. Importar o pacote não executa I/O.
"""

from __future__ import annotations

from .erros import CalculadoraError, DivisaoPorZeroError
from .operacoes import dividir, multiplicar, somar, subtrair

__all__ = [
    "CalculadoraError",
    "DivisaoPorZeroError",
    "somar",
    "subtrair",
    "multiplicar",
    "dividir",
]
