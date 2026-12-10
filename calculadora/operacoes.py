"""Operações aritméticas puras reutilizáveis pela camada de consola.

Este módulo não faz I/O nem valida entradas: recebe operandos numéricos e
devolve o resultado. Toda a validação e apresentação de erros pertence às
camadas superiores.

Regra de tipo do resultado:

- quando ambos os operandos são ``int``, o resultado é ``int``;
- quando pelo menos um operando é ``float``, o resultado é ``float``.
"""

from __future__ import annotations

from typing import Union

Numero = Union[int, float]

__all__ = ["Numero", "somar", "subtrair", "multiplicar"]


def _resultado(a: Numero, b: Numero, valor: Numero) -> Numero:
    """Normaliza o resultado para a regra de tipo do módulo.

    Args:
        a: Primeiro operando usado no cálculo.
        b: Segundo operando usado no cálculo.
        valor: Resultado bruto da operação aritmética.

    Returns:
        ``valor`` como ``int`` se ambos os operandos forem ``int``,
        caso contrário ``float``.
    """
    if isinstance(a, int) and isinstance(b, int):
        return int(valor)
    return float(valor)


def somar(a: Numero, b: Numero) -> Numero:
    """Soma dois operandos numéricos.

    Args:
        a: Primeiro operando (``int`` ou ``float``).
        b: Segundo operando (``int`` ou ``float``).

    Returns:
        A soma ``a + b``: ``int`` se ambos os operandos forem inteiros,
        ``float`` se pelo menos um for decimal.

    Examples:
        >>> somar(2, 3)
        5
        >>> somar(-1.5, 0.5)
        -1.0
    """
    return _resultado(a, b, a + b)


def subtrair(a: Numero, b: Numero) -> Numero:
    """Subtrai ``b`` a ``a``, suportando resultados negativos.

    Args:
        a: Operando aditivo (``int`` ou ``float``).
        b: Operando subtrativo (``int`` ou ``float``).

    Returns:
        A diferença ``a - b``: ``int`` se ambos os operandos forem inteiros,
        ``float`` se pelo menos um for decimal.

    Examples:
        >>> subtrair(3, 5)
        -2
        >>> subtrair(-1.5, 2.5)
        -4.0
    """
    return _resultado(a, b, a - b)


def multiplicar(a: Numero, b: Numero) -> Numero:
    """Multiplica dois operandos numéricos, incluindo operandos decimais.

    Args:
        a: Primeiro operando (``int`` ou ``float``).
        b: Segundo operando (``int`` ou ``float``).

    Returns:
        O produto ``a * b``: ``int`` se ambos os operandos forem inteiros,
        ``float`` se pelo menos um for decimal.

    Examples:
        >>> multiplicar(4, 2.5)
        10.0
        >>> multiplicar(-2, 3)
        -6
    """
    return _resultado(a, b, a * b)
