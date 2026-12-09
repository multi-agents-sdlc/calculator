"""Leitura e validação da entrada do utilizador.

Concentra aqui as regras de aceitação da task:

* um operando só é aceite se for um número finito;
* um operador só é aceite se corresponder a ``+``, ``-``, ``*`` ou ``/``
  (ou à opção de menu equivalente);
* a opção de saída é reconhecida explicitamente.

Toda a entrada é tratada como não confiável: as funções recebem texto bruto e
devolvem valores já validados, ou levantam um erro de domínio com uma mensagem
compreensível para o utilizador.
"""

from __future__ import annotations

import math
import unicodedata
from typing import Dict, Final

from .errors import InvalidOperandError, InvalidOperationError
from .operations import Operation

#: Número da opção de saída apresentada no menu.
EXIT_CHOICE: Final[str] = "5"

#: Formas aceites para pedir a saída da aplicação.
EXIT_ALIASES: Final = frozenset(
    {"5", "sair", "saida", "s", "q", "fim", "exit", "quit"}
)

#: Equivalências aceites para cada operação: símbolo, número do menu e nome.
_OPERATION_ALIASES: Final[Dict[str, Operation]] = {
    "+": Operation.ADDITION,
    "1": Operation.ADDITION,
    "adicao": Operation.ADDITION,
    "soma": Operation.ADDITION,
    "somar": Operation.ADDITION,
    "-": Operation.SUBTRACTION,
    "2": Operation.SUBTRACTION,
    "subtracao": Operation.SUBTRACTION,
    "subtrair": Operation.SUBTRACTION,
    "*": Operation.MULTIPLICATION,
    "3": Operation.MULTIPLICATION,
    "multiplicacao": Operation.MULTIPLICATION,
    "multiplicar": Operation.MULTIPLICATION,
    "/": Operation.DIVISION,
    "4": Operation.DIVISION,
    "divisao": Operation.DIVISION,
    "dividir": Operation.DIVISION,
}

#: Normaliza símbolos tipográficos que os utilizadores podem introduzir.
_SYMBOL_TRANSLATION = {
    ord("×"): "*",
    ord("✕"): "*",
    ord("÷"): "/",
    ord(":"): "/",
    ord("−"): "-",  # U+2212 minus sign
    ord("–"): "-",  # en dash
    ord("—"): "-",  # em dash
}

_OPERAND_HINT = "Introduza um número, por exemplo 12, 3.5 ou -7."


def _fold(text: str) -> str:
    """Normaliza texto: sem acentos, minúsculas, espaços colapsados."""
    decomposed = unicodedata.normalize("NFKD", text)
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    translated = stripped.translate(_SYMBOL_TRANSLATION)
    return " ".join(translated.split()).lower()


def _as_text(raw: object) -> str:
    return "" if raw is None else str(raw).strip()


def parse_operand(raw: object, *, label: str = "operando") -> float:
    """Valida e converte um operando introduzido pelo utilizador.

    Aceita inteiros, decimais com ``.`` ou ``,`` e valores negativos.

    >>> parse_operand(" 12 ")
    12.0
    >>> parse_operand("3,5")
    3.5

    Levanta :class:`InvalidOperandError` para entradas vazias, texto não
    numérico ou valores não finitos (``nan``, ``inf``).
    """
    text = _as_text(raw)
    if not text:
        raise InvalidOperandError(
            f"O {label} não pode estar vazio. {_OPERAND_HINT}"
        )

    compact = "".join(text.split()).replace(",", ".")
    try:
        value = float(compact)
    except (TypeError, ValueError):
        raise InvalidOperandError(
            f"'{text}' não é um número válido. {_OPERAND_HINT}"
        ) from None

    if not math.isfinite(value):
        raise InvalidOperandError(
            f"'{text}' não é um número finito. {_OPERAND_HINT}"
        )

    return value


def validate_operation(raw: object) -> Operation:
    """Valida a opção de operação escolhida pelo utilizador.

    Aceita os símbolos ``+``, ``-``, ``*`` e ``/``, os números do menu
    (``1``-``4``) e os nomes das operações.

    >>> validate_operation("+") is Operation.ADDITION
    True

    Levanta :class:`InvalidOperationError` para qualquer outra entrada.
    """
    text = _as_text(raw)
    key = _fold(text)
    try:
        return _OPERATION_ALIASES[key]
    except KeyError:
        raise InvalidOperationError(
            f"Opção inválida: '{text}'. "
            "Escolha +, -, * ou / (ou 5 para sair)."
        ) from None


def is_exit(raw: object) -> bool:
    """Indica se a entrada corresponde ao pedido de saída da aplicação."""
    return _fold(_as_text(raw)) in EXIT_ALIASES
