"""Operações aritméticas puras, sem qualquer dependência de I/O.

Este módulo não imprime nada nem executa cálculos na importação: expõe
apenas as quatro funções utilizadas pela camada de consola.
"""

from __future__ import annotations

from typing import Union

Numero = Union[int, float]

__all__ = ["somar", "subtrair", "multiplicar", "dividir"]


def _validar_operando(valor: Numero, nome: str) -> Numero:
    """Garante que o operando é um número (``int`` ou ``float``)."""
    if not isinstance(valor, (int, float)):
        raise TypeError(
            f"O operando '{nome}' deve ser int ou float, recebido {type(valor).__name__}."
        )
    return valor


def somar(a: Numero, b: Numero) -> Numero:
    """Devolve a soma de ``a`` e ``b``."""
    return _validar_operando(a, "a") + _validar_operando(b, "b")


def subtrair(a: Numero, b: Numero) -> Numero:
    """Devolve a diferença entre ``a`` e ``b`` (pode ser negativa)."""
    return _validar_operando(a, "a") - _validar_operando(b, "b")


def multiplicar(a: Numero, b: Numero) -> Numero:
    """Devolve o produto de ``a`` por ``b``."""
    return _validar_operando(a, "a") * _validar_operando(b, "b")


def dividir(a: Numero, b: Numero) -> float:
    """Devolve o quociente de ``a`` por ``b``.

    Levanta ``ZeroDivisionError`` quando ``b`` é zero (comportamento
    nativo do Python), em vez de devolver ``None`` ou infinito.
    """
    return _validar_operando(a, "a") / _validar_operando(b, "b")
