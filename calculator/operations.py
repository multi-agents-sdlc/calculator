"""Operações aritméticas básicas da calculadora.

Este módulo concentra as regras de domínio puras (sem I/O, sem framework),
para que possam ser reutilizadas pela CLI e testadas isoladamente.
"""

from __future__ import annotations

import math
from numbers import Real

__all__ = ["subtrair"]

# Mensagens de erro estáveis, reutilizadas pelos testes e pela camada de UI.
ERRO_ENTRADA_VAZIA = "Entrada vazia: informe um número inteiro ou decimal."
ERRO_ENTRADA_NAO_NUMERICA = (
    "Entrada inválida: '{valor}' não é um número. Informe um inteiro ou decimal."
)
ERRO_ENTRADA_NAO_FINITA = "Entrada inválida: o número deve ser finito."


def _validar_numero(valor: object, nome_campo: str) -> Real:
    """Valida que ``valor`` é um número real, finito e não booleano.

    Args:
        valor: valor recebido da camada de entrada (considerado não confiável).
        nome_campo: nome do parâmetro, usado apenas na mensagem de erro.

    Raises:
        ValueError: se o valor for vazio, não numérico, booleano ou não finito.
    """
    if valor is None or (isinstance(valor, str) and not valor.strip()):
        raise ValueError(f"{ERRO_ENTRADA_VAZIA} (campo: {nome_campo})")

    # ``bool`` é subclasse de ``int``; não deve ser aceite como número.
    if isinstance(valor, bool) or not isinstance(valor, Real):
        raise ValueError(
            ERRO_ENTRADA_NAO_NUMERICA.format(valor=valor) + f" (campo: {nome_campo})"
        )

    if isinstance(valor, float) and not math.isfinite(valor):
        raise ValueError(f"{ERRO_ENTRADA_NAO_FINITA} (campo: {nome_campo})")

    return valor


def subtrair(minuendo: object, subtraendo: object) -> Real:
    """Devolve a diferença entre dois números.

    Suporta inteiros e decimais (``int``/``float``), incluindo mistos.

    Args:
        minuendo: número do qual se subtrai.
        subtraendo: número a subtrair.

    Returns:
        A diferença ``minuendo - subtraendo``, preservando o tipo numérico
        resultante da operação.

    Raises:
        ValueError: se alguma entrada for vazia ou não numérica.

    Examples:
        >>> subtrair(10, 3)
        7
        >>> subtrair(5.5, 2.25)
        3.25
    """
    valor_minuendo = _validar_numero(minuendo, "minuendo")
    valor_subtraendo = _validar_numero(subtraendo, "subtraendo")
    return valor_minuendo - valor_subtraendo
