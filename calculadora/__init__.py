"""Calculadora de consola.

Pacote da aplicação: expõe o contrato das operações aritméticas
(:mod:`calculadora.operacoes`) e a interação de consola (:mod:`calculadora.cli`).
"""

from calculadora.operacoes import dividir, multiplicar, somar, subtrair

__all__ = ["somar", "subtrair", "multiplicar", "dividir"]

__version__ = "0.1.0"
