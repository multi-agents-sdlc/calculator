"""Calculadora de consola.

O núcleo aritmético vive em :mod:`calculadora.operacoes` e pode ser importado
sem qualquer interação com o utilizador.
"""

from .operacoes import (
    DivisaoPorZeroError,
    Numero,
    dividir,
    multiplicar,
    somar,
    subtrair,
)

__all__ = [
    "DivisaoPorZeroError",
    "Numero",
    "somar",
    "subtrair",
    "multiplicar",
    "dividir",
]
