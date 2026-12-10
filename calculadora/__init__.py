"""Calculadora de consola.

O pacote expõe o núcleo aritmético em :mod:`calculadora.operacoes`.
A importação não produz saída nem executa cálculos.
"""

from .operacoes import dividir, multiplicar, somar, subtrair

__all__ = ["somar", "subtrair", "multiplicar", "dividir"]
