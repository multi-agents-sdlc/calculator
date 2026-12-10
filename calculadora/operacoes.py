"""Núcleo aritmético puro da calculadora.

Este módulo expõe apenas funções puras para ``+``, ``-`` e ``*``. Não lê
``stdin``, não escreve em ``stdout``/``stderr``, não registra logs e não
mantém estado entre chamadas, pelo que pode ser usado por qualquer camada
(consola, web, testes) sem efeitos colaterais.

Contrato de tipos
-----------------
As funções aceitam ``int`` e ``float``. O resultado é:

* ``int`` quando **ambos** os operandos são inteiros (aritmética inteira em
  Python é sempre exata e preserva precisão arbitrária);
* ``float`` quando pelo menos um dos operandos é decimal.

O tipo ``bool`` não faz parte do contrato: sendo subtipo de ``int`` em
Python, é tratado como decimal para não converter silenciosamente valores
booleanos em inteiros.

A validação de entradas (por exemplo, operandos não numéricos vindos da
consola) **não** é feita aqui — pertence à camada de validação da consola.
"""

from typing import Union

Numero = Union[int, float]
"""Tipo aceito pelas operações: ``int`` ou ``float``."""

__all__ = ["Numero", "somar", "subtrair", "multiplicar"]


def _e_inteiro(valor: Numero) -> bool:
    """Indica se ``valor`` é um inteiro "puro" (``bool`` excluído)."""
    return isinstance(valor, int) and not isinstance(valor, bool)


def _resultado(valor: Numero, a: Numero, b: Numero) -> Numero:
    """Normaliza ``valor`` segundo o contrato de tipos do módulo.

    Args:
        valor: Resultado bruto da operação aritmética.
        a: Primeiro operando original.
        b: Segundo operando original.

    Returns:
        ``int`` se ``a`` e ``b`` forem inteiros; ``float`` caso contrário.
    """
    if not isinstance(valor, (int, float)):
        raise TypeError("operands must produce a numeric result")
    if _e_inteiro(a) and _e_inteiro(b):
        return int(valor)
    return float(valor)


def somar(a: Numero, b: Numero) -> Numero:
    """Soma dois números.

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
        >>> somar(0, 0)
        0
    """
    return _resultado(a + b, a, b)


def subtrair(a: Numero, b: Numero) -> Numero:
    """Subtrai ``b`` de ``a``.

    Resultados negativos são suportados sem qualquer restrição.

    Args:
        a: Operando ao qual se subtrai (``int`` ou ``float``).
        b: Operando subtraído (``int`` ou ``float``).

    Returns:
        A diferença ``a - b``: ``int`` se ambos os operandos forem
        inteiros, ``float`` se pelo menos um for decimal.

    Examples:
        >>> subtrair(3, 5)
        -2
        >>> subtrair(-1.5, 2.5)
        -4.0
        >>> subtrair(10, 4)
        6
    """
    return _resultado(a - b, a, b)


def multiplicar(a: Numero, b: Numero) -> Numero:
    """Multiplica dois números.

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
        >>> multiplicar(0.5, 0.5)
        0.25
    """
    return _resultado(a * b, a, b)
