"""Leitura da entrada do utilizador e respetiva representação interna."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable

PROMPT_PRIMEIRO_OPERANDO = "Primeiro operando: "
PROMPT_OPERADOR = "Operador (+, -, *, /): "
PROMPT_SEGUNDO_OPERANDO = "Segundo operando: "

Leitor = Callable[[str], str]


@dataclass(frozen=True)
class EntradaCalculo:
    """Valores lidos do utilizador, prontos para a camada de dispatch.

    Os operandos são mantidos como texto: a conversão para número, a validação
    do operador e o próprio cálculo pertencem a tarefas seguintes.
    """

    operando_esquerdo: str
    operador: str
    operando_direito: str


def ler_entrada(ler: Leitor | None = None) -> EntradaCalculo:
    """Lê sequencialmente os dois operandos e o operador.

    ``ler`` permite injetar um leitor alternativo nos testes; por omissão é
    usado ``input``, resolvido no momento da chamada para que substituições de
    ``builtins.input`` continuem a ter efeito.
    """
    if ler is None:
        ler = input

    operando_esquerdo = ler(PROMPT_PRIMEIRO_OPERANDO)
    operador = ler(PROMPT_OPERADOR)
    operando_direito = ler(PROMPT_SEGUNDO_OPERANDO)

    return EntradaCalculo(
        operando_esquerdo=operando_esquerdo,
        operador=operador,
        operando_direito=operando_direito,
    )
