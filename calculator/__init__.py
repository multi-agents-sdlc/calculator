"""Pacote da calculadora.

Disponibiliza as operações aritméticas básicas e o erro de domínio usado para
comunicar entradas inválidas ao utilizador.
"""

from .errors import CalculatorError
from .operations import divide, to_number

__all__ = ["CalculatorError", "divide", "to_number"]
