"""Contrato público das operações aritméticas da calculadora.

Este módulo centraliza a assinatura pública das quatro operações suportadas.
A implementação da lógica aritmética é âmbito de uma tarefa seguinte; até lá
cada função existe como contrato explícito e levanta ``NotImplementedError``
quando é invocada.

Contrato comum
--------------
``Numero = Union[int, float]``

* Cada função recebe dois operandos numéricos (``int`` ou ``float``) e devolve
  um ``Numero``.
* O tipo do resultado segue a aritmética nativa do Python: ``int`` quando ambos
  os operandos são ``int`` e o resultado é exato, ``float`` caso contrário
  (por exemplo ``2.5 * 4`` devolve ``10.0``).
* :func:`dividir` usa sempre divisão real (``/``) e levanta
  ``ZeroDivisionError`` quando o divisor é ``0``. Traduzir essa exceção numa
  mensagem para o utilizador é responsabilidade da camada de consola
  (:mod:`calculadora.cli`).
"""

from __future__ import annotations

from typing import Union

Numero = Union[int, float]


def somar(a: Numero, b: Numero) -> Numero:
    """Devolve a soma ``a + b``."""
    raise NotImplementedError("somar: lógica aritmética a implementar")


def subtrair(a: Numero, b: Numero) -> Numero:
    """Devolve a diferença ``a - b``."""
    raise NotImplementedError("subtrair: lógica aritmética a implementar")


def multiplicar(a: Numero, b: Numero) -> Numero:
    """Devolve o produto ``a * b``."""
    raise NotImplementedError("multiplicar: lógica aritmética a implementar")


def dividir(a: Numero, b: Numero) -> Numero:
    """Devolve o quociente real ``a / b``.

    Levanta ``ZeroDivisionError`` quando ``b`` é ``0``.
    """
    raise NotImplementedError("dividir: lógica aritmética a implementar")
