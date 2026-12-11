"""Calculadora de consola.

Pacote da aplicação: expõe o contrato das operações aritméticas
(:mod:`calculadora.operacoes`) e a interação de consola (:mod:`calculadora.cli`).

O núcleo aritmético pode ser importado sem qualquer interação com o utilizador.
"""

from calculadora.operacoes import (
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

__version__ = "0.1.0"
