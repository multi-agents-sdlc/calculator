"""Operações aritméticas básicas da calculadora.

Cada operação recebe dois operandos que podem ser números (`int` ou `float`)
ou texto numérico (o que acontece quando a entrada vem do terminal ou de um
formulário). Entradas vazias ou não numéricas produzem `ValueError` com uma
mensagem em português, para que a camada de interface possa mostrar o erro ao
utilizador sem tratar exceções internas do Python.
"""

from __future__ import annotations

import math
from typing import Union

Number = Union[int, float]

__all__ = ["multiplicar", "MENSAGEM_ENTRADA_INVALIDA"]

#: Mensagem genérica devolvida quando a entrada não representa um número.
MENSAGEM_ENTRADA_INVALIDA = "Entrada inválida: introduza dois números válidos."


def _converter_numero(valor: object, nome: str) -> Number:
    """Converte `valor` num número inteiro ou decimal.

    Aceita `int`, `float` e texto numérico (com espaços ou sinal opcionais).
    Levanta `ValueError` com uma mensagem explícita para entradas vazias,
    não numéricas ou não suportadas.
    """
    if isinstance(valor, bool):
        raise ValueError(
            f"Entrada inválida: {nome} deve ser um número inteiro ou decimal."
        )

    if isinstance(valor, (int, float)):
        numero: Number = valor
    elif isinstance(valor, str):
        texto = valor.strip()
        if not texto:
            raise ValueError(f"Entrada inválida: {nome} está vazio.")
        try:
            numero = int(texto)
        except ValueError:
            try:
                numero = float(texto)
            except ValueError:
                raise ValueError(
                    f"Entrada inválida: {nome} = {valor!r} não é numérico."
                ) from None
    else:
        raise ValueError(
            f"Entrada inválida: {nome} deve ser um número inteiro ou decimal."
        )

    if isinstance(numero, float) and (math.isnan(numero) or math.isinf(numero)):
        raise ValueError(
            f"Entrada inválida: {nome} deve ser um número finito."
        )

    return numero


def multiplicar(primeiro_operando: object, segundo_operando: object) -> Number:
    """Devolve o produto de dois números.

    Args:
        primeiro_operando: Número inteiro, decimal ou texto numérico.
        segundo_operando: Número inteiro, decimal ou texto numérico.

    Returns:
        O produto dos dois operandos, preservando `int` quando ambos os
        operandos são inteiros.

    Raises:
        ValueError: Se algum dos operandos estiver vazio ou não for numérico.

    Examples:
        >>> multiplicar(3, 4)
        12
        >>> multiplicar("2.5", 4)
        10.0
    """
    esquerdo = _converter_numero(primeiro_operando, "o primeiro número")
    direito = _converter_numero(segundo_operando, "o segundo número")
    return esquerdo * direito
