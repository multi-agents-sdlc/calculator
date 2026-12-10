"""Operações aritméticas puras da calculadora.

Contrato do módulo:

* cada função recebe dois operandos numéricos (``int`` ou ``float``);
* o valor de retorno é sempre ``float``, mantendo a semântica nativa de
  ``float`` do Python 3 (sem arredondamento implícito);
* não há I/O: o módulo não imprime nem lê entrada do utilizador, pelo que pode
  ser importado em segurança por qualquer camada.

A divisão é sempre real (``/``), nunca inteira (``//``). Quando o divisor é
zero, :func:`dividir` levanta :class:`~calculadora.erros.DivisaoPorZeroError`
em vez de propagar ``ZeroDivisionError`` ou devolver ``inf``/``None``.
"""

from __future__ import annotations

from .erros import DivisaoPorZeroError

Numero = int | float

__all__ = ["somar", "subtrair", "multiplicar", "dividir"]


def _converter_operando(valor: Numero, nome: str) -> float:
    """Valida e normaliza um operando para ``float``.

    Rejeita valores que não sejam números para impedir coerções silenciosas
    (por exemplo, concatenar ``"2"`` com ``"3"``) na fronteira do domínio.
    """

    if not isinstance(valor, (int, float)):
        raise TypeError(
            f"O operando '{nome}' deve ser numérico (int ou float); "
            f"recebido {type(valor).__name__}."
        )
    return float(valor)


def somar(a: Numero, b: Numero) -> float:
    """Devolve a soma de ``a`` com ``b`` como ``float``."""

    return _converter_operando(a, "a") + _converter_operando(b, "b")


def subtrair(a: Numero, b: Numero) -> float:
    """Devolve a diferença ``a - b`` como ``float`` (pode ser negativa)."""

    return _converter_operando(a, "a") - _converter_operando(b, "b")


def multiplicar(a: Numero, b: Numero) -> float:
    """Devolve o produto de ``a`` por ``b`` como ``float``."""

    return _converter_operando(a, "a") * _converter_operando(b, "b")


def dividir(a: Numero, b: Numero) -> float:
    """Devolve o quociente real ``a / b`` como ``float``.

    Levanta:
        DivisaoPorZeroError: se ``b`` for zero (incluindo ``0.0`` e ``-0.0``).
    """

    numerador = _converter_operando(a, "a")
    divisor = _converter_operando(b, "b")

    if divisor == 0:
        raise DivisaoPorZeroError()

    return numerador / divisor
