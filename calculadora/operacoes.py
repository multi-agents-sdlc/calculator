"""Operações aritméticas puras da calculadora.

Este módulo é independente de qualquer interface: não faz `print`, não lê
`input` e não formata resultados. Apenas recebe operandos numéricos e devolve
o respetivo resultado numérico.
"""

from __future__ import annotations

from typing import Union

__all__ = [
    "DivisaoPorZeroError",
    "Numero",
    "somar",
    "subtrair",
    "multiplicar",
    "dividir",
]

#: Tipo aceite pelas operações: inteiros e floats.
Numero = Union[int, float]


class DivisaoPorZeroError(ArithmeticError):
    """Erro levantado quando o divisor de uma divisão é zero.

    Deliberadamente não herda de :class:`ZeroDivisionError`: quem consome estas
    funções trata o erro de domínio explicitamente em vez de apanhar a exceção
    genérica levantada pelo operador ``/``.
    """


def somar(a: Numero, b: Numero) -> Numero:
    """Devolve a soma de ``a`` e ``b``."""
    return a + b


def subtrair(a: Numero, b: Numero) -> Numero:
    """Devolve a diferença entre ``a`` e ``b``."""
    return a - b


def multiplicar(a: Numero, b: Numero) -> Numero:
    """Devolve o produto de ``a`` por ``b``."""
    return a * b


def dividir(a: Numero, b: Numero) -> float:
    """Devolve o quociente real (não inteiro) de ``a`` por ``b``.

    Levanta :class:`DivisaoPorZeroError` quando ``b`` é zero.
    """
    if b == 0:
        raise DivisaoPorZeroError("não é possível dividir por zero")
    return a / b
