"""Operações aritméticas puras da calculadora.

Este módulo centraliza o contrato público e a implementação das quatro
operações suportadas. É independente de qualquer interface: não faz `print`,
não lê `input` e não formata resultados. Apenas recebe operandos numéricos e
devolve o respetivo resultado numérico.

Contrato comum
--------------
``Numero = Union[int, float]``

* Cada função recebe dois operandos numéricos (``int`` ou ``float``) e devolve
  um ``Numero``.
* O tipo do resultado segue a aritmética nativa do Python: ``int`` quando ambos
  os operandos são ``int`` e o resultado é exato, ``float`` caso contrário
  (por exemplo ``2.5 * 4`` devolve ``10.0``).
* :func:`dividir` usa sempre divisão real (``/``) e levanta
  :class:`DivisaoPorZeroError` quando o divisor é ``0``. Traduzir essa exceção
  numa mensagem para o utilizador é responsabilidade da camada de consola
  (:mod:`calculadora.cli`).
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
    """Devolve a soma ``a + b``."""
    return a + b


def subtrair(a: Numero, b: Numero) -> Numero:
    """Devolve a diferença ``a - b``."""
    return a - b


def multiplicar(a: Numero, b: Numero) -> Numero:
    """Devolve o produto ``a * b``."""
    return a * b


def dividir(a: Numero, b: Numero) -> float:
    """Devolve o quociente real (não inteiro) ``a / b``.

    Levanta :class:`DivisaoPorZeroError` quando ``b`` é zero.
    """
    if b == 0:
        raise DivisaoPorZeroError("não é possível dividir por zero")
    return a / b
