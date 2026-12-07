"""Operações aritméticas básicas da calculadora.

Cada função valida os operandos na fronteira do domínio e devolve o resultado
numérico. Entradas inválidas resultam em ``InvalidOperandError``.
"""

from __future__ import annotations

from .numbers import Number, to_number


def add(left: object, right: object) -> Number:
    """Soma dois números.

    Aceita inteiros, decimais e texto numérico (ex.: ``"2"``, ``"-3.5"``,
    ``"3,5"``). Se pelo menos um operando for decimal, o resultado é ``float``;
    caso contrário o resultado é ``int``.

    Args:
        left: primeira parcela.
        right: segunda parcela.

    Returns:
        A soma de ``left`` e ``right``.

    Raises:
        InvalidOperandError: se algum operando estiver vazio, for booleano,
            NaN/infinito ou não numérico.

    Examples:
        >>> add(2, 3)
        5
        >>> add("2", "0.5")
        2.5
    """
    left_number = to_number(left, field="primeiro operando")
    right_number = to_number(right, field="segundo operando")

    return left_number + right_number
