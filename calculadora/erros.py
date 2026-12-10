"""Exceções de domínio do pacote :mod:`calculadora`.

Este módulo não faz I/O e não depende de nenhuma camada de interface, para que
as exceções possam ser reutilizadas pela consola, por testes e por futuros
adaptadores (por exemplo, uma CLI com argumentos ou uma API).
"""

from __future__ import annotations


class CalculadoraError(Exception):
    """Exceção base para todos os erros de domínio da calculadora."""


class DivisaoPorZeroError(CalculadoraError):
    """Levantada quando uma divisão tem divisor igual a zero.

    Substitui o :class:`ZeroDivisionError` nativo do Python para que a camada
    de consola possa distinguir falhas de domínio esperadas de erros de
    programação, sem expor stack traces ao utilizador.
    """

    def __init__(self, mensagem: str = "Não é possível dividir por zero.") -> None:
        super().__init__(mensagem)
