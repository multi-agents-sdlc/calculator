"""Leitura sequencial dos valores introduzidos pelo utilizador."""

from dataclasses import dataclass
from typing import Callable, Optional

PROMPT_OPERANDO_ESQUERDO = "Primeiro operando: "
PROMPT_OPERADOR = "Operador (+, -, *, /): "
PROMPT_OPERANDO_DIREITO = "Segundo operando: "

OPERADORES_VALIDOS = ("+", "-", "*", "/")

Leitor = Callable[[str], str]


@dataclass(frozen=True)
class EntradaCalculo:
    """Os três valores recolhidos, prontos a serem consumidos pelo dispatch.

    Os valores são mantidos em texto, tal como foram introduzidos: a validação
    e a conversão pertencem às camadas seguintes.
    """

    operando_esquerdo: str
    operador: str
    operando_direito: str


def ler_entrada(ler: Optional[Leitor] = None) -> EntradaCalculo:
    """Lê, por esta ordem, o operando esquerdo, o operador e o operando direito.

    ``ler`` permite injetar um leitor alternativo (por omissão usa ``input``,
    que é resolvido em tempo de chamada e por isso permanece substituível).
    """
    leitor: Leitor = input if ler is None else ler

    operando_esquerdo = leitor(PROMPT_OPERANDO_ESQUERDO)
    operador = leitor(PROMPT_OPERADOR)
    operando_direito = leitor(PROMPT_OPERANDO_DIREITO)

    return EntradaCalculo(
        operando_esquerdo=operando_esquerdo,
        operador=operador,
        operando_direito=operando_direito,
    )
