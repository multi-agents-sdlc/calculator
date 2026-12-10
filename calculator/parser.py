"""Parsing das expressões introduzidas na consola.

Contrato definido nesta tarefa: ``parse_expression`` recebe o texto escrito
pelo utilizador (ex.: ``"2 + 3"``, ``"-2.5 * 4"``) e devolve a operação
interpretada. A implementação pertence à tarefa de parsing.

Toda a entrada externa é considerada não confiável: qualquer expressão que não
seja uma operação binária válida deve resultar em ``ParseError``, para que a
CLI a apresente como mensagem legível em vez de propagar uma stack trace.
"""

from __future__ import annotations

from typing import NamedTuple


class ParseError(ValueError):
    """A expressão introduzida não é uma operação binária válida."""


class Expression(NamedTuple):
    """Operação binária interpretada: ``left operator right``."""

    left: float
    operator: str
    right: float


def parse_expression(expression: str) -> Expression:
    """Interpreta ``expression`` e devolve a operação binária correspondente.

    Levanta ``ParseError`` quando a expressão é vazia ou inválida.
    """
    raise NotImplementedError("parse_expression será implementada na tarefa de parsing.")
