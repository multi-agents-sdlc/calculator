"""Operações aritméticas puras da calculadora.

Regras de domínio sem I/O: nada aqui lê ``input()``, converte texto ou
imprime resultados. A validação de formato de entrada pertence às camadas
de interface; aqui garante-se apenas que os operandos são números.
"""

from __future__ import annotations

from numbers import Real

from .errors import InvalidOperandError

__all__ = ["Number", "add"]

#: Tipos numéricos aceites pelas operações (ver ``_ensure_number``).
Number = int | float


def add(left: Number, right: Number) -> Number:
    """Devolve a soma de ``left`` e ``right``.

    Preserva a natureza dos números recebidos: ``int`` com ``int`` devolve
    ``int`` (sem perda de precisão), e qualquer ``float`` envolvido devolve
    ``float``.

    Args:
        left: Primeira parcela.
        right: Segunda parcela.

    Returns:
        A soma das duas parcelas.

    Raises:
        InvalidOperandError: Se algum operando não for ``int`` nem ``float``.

    Examples:
        >>> add(2, 3)
        5
        >>> add(2.5, 0.5)
        3.0
    """
    return _ensure_number(left, "left") + _ensure_number(right, "right")


def _ensure_number(value: object, operand_name: str) -> Number:
    """Valida um operando, rejeitando ``bool`` e tipos não numéricos."""
    # ``bool`` é subclasse de ``int``: True + True == 2 não é soma desejada.
    if isinstance(value, bool) or not isinstance(value, Real):
        raise InvalidOperandError(operand_name, value)
    return value
