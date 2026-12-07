"""Fachada da calculadora: valida entradas e devolve resultado ou mensagem.

Esta camada concentra a conversão/validação de input (que pode vir de um
formulário, CLI ou API) para que as operações puras de
:mod:`calculator.operations` permaneçam simples e testáveis.
"""

from __future__ import annotations

from numbers import Real
from typing import Optional, Union

from calculator.errors import (
    CalculationError,
    InvalidNumberError,
    UnsupportedOperationError,
)
from calculator.operations import divide

__all__ = ["DIVISION_OPERATIONS", "calculate", "parse_number"]

#: Entrada aceite pela fachada: número, texto do utilizador ou ausência de valor.
NumberInput = Union[Real, str, None]

#: Alias aceites para a operação de divisão (nomes em pt/en e símbolos).
DIVISION_OPERATIONS = frozenset(
    {"divide", "divisao", "divisão", "division", "/", "÷"}
)

_EMPTY_MESSAGE = "Erro: entrada vazia. Introduza um número."
_INVALID_MESSAGE = "Erro: {value!r} não é um número válido."


def parse_number(value: NumberInput, label: Optional[str] = None) -> float:
    """Converte ``value`` num ``float``, validando entradas vazias ou inválidas.

    Args:
        value: Número, texto ou ``None`` introduzido pelo utilizador.
        label: Descrição opcional do campo, usada em mensagens de tipo inválido.

    Returns:
        O valor convertido em ``float``.

    Raises:
        InvalidNumberError: Se a entrada for vazia, booleana ou não numérica.
    """
    if value is None:
        raise InvalidNumberError(_EMPTY_MESSAGE)

    if isinstance(value, bool):
        raise InvalidNumberError(_INVALID_MESSAGE.format(value=value))

    if isinstance(value, Real):
        return float(value)

    if isinstance(value, str):
        text = value.strip()
        if not text:
            raise InvalidNumberError(_EMPTY_MESSAGE)
        try:
            return float(text.replace(" ", "").replace(",", "."))
        except ValueError as exc:
            raise InvalidNumberError(
                _INVALID_MESSAGE.format(value=value)
            ) from exc

    description = f"o {label}" if label else "o valor"
    raise InvalidNumberError(
        f"Erro: {description} tem um tipo inválido ({type(value).__name__})."
    )


def calculate(
    dividend: NumberInput,
    divisor: NumberInput,
    operation: str = "/",
) -> Union[float, str]:
    """Executa a divisão pedida e devolve o quociente ou uma mensagem de erro.

    Args:
        dividend: Dividendo introduzido pelo utilizador (número ou texto).
        divisor: Divisor introduzido pelo utilizador (número ou texto).
        operation: Nome da operação; por omissão a divisão.

    Returns:
        O quociente como ``float`` em caso de sucesso, ou uma mensagem de erro
        legível (``str``) quando a entrada é inválida ou o divisor é zero.
    """
    try:
        name = (operation or "").strip().lower()
        if name and name not in DIVISION_OPERATIONS:
            raise UnsupportedOperationError(
                f"Erro: operação {operation!r} não suportada."
            )

        return divide(
            parse_number(dividend, "dividendo"),
            parse_number(divisor, "divisor"),
        )
    except CalculationError as exc:
        return str(exc)
