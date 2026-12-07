"""Normalização de operandos.

Todo o input externo (formulário, CLI, query string) chega como texto; este
módulo é a única fronteira que converte esse input em ``int`` ou ``float``
validados, levantando ``InvalidOperandError`` para entradas vazias ou não
numéricas.
"""

from __future__ import annotations

import math
import re

from .errors import InvalidOperandError

# Formato aceite: sinal opcional, parte inteira e/ou decimal e expoente opcional.
# Aceita "12", "-3.5", ".5", "2e3" e a variante decimal com vírgula ("3,5").
_NUMBER_PATTERN = re.compile(r"^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$")

INTEGER_PATTERN = re.compile(r"^[+-]?\d+$")

Number = int | float


def to_number(value: object, *, field: str = "operando") -> Number:
    """Converte ``value`` num ``int`` ou ``float`` válido.

    Args:
        value: valor recebido do exterior (int, float ou str).
        field: nome do campo usado nas mensagens de erro.

    Raises:
        InvalidOperandError: se o valor for ausente, vazio, booleano,
            não numérico, NaN ou infinito.
    """
    if value is None:
        raise InvalidOperandError(
            f"O {field} é obrigatório: insira um número.", value=value
        )

    # ``bool`` é subclasse de ``int``; True/False não são operandos válidos.
    if isinstance(value, bool):
        raise InvalidOperandError(
            f"O {field} deve ser um número e não um valor booleano.", value=value
        )

    if isinstance(value, int):
        return value

    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            raise InvalidOperandError(
                f"O {field} deve ser um número finito.", value=value
            )
        return value

    if isinstance(value, str):
        return _parse_text(value, field=field)

    raise InvalidOperandError(
        f"O {field} deve ser um número (inteiro ou decimal).", value=value
    )


def _parse_text(raw: str, *, field: str) -> Number:
    text = raw.strip()

    if not text:
        raise InvalidOperandError(
            f"O {field} está vazio: insira um número.", value=raw
        )

    if "_" in text:
        raise InvalidOperandError(
            f"O {field} contém um formato numérico inválido: {raw!r}.", value=raw
        )

    normalized = text.replace(",", ".")

    if not _NUMBER_PATTERN.fullmatch(normalized):
        raise InvalidOperandError(
            f"O {field} não é numérico: {raw!r}.", value=raw
        )

    if INTEGER_PATTERN.fullmatch(normalized):
        return int(normalized)

    return float(normalized)
