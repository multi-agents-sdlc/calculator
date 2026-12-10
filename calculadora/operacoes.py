"""Operações aritméticas puras e dispatch de operadores.

Este módulo concentra a lógica de cálculo e não faz entrada/saída: as funções
recebem operandos numéricos (``int`` ou ``float``) e devolvem o resultado. O
parsing de expressões e o ciclo REPL pertencem à camada de consola
(``calculadora.__main__``), que aqui encontra um mapeamento explícito entre o
operador textual e a função respetiva.
"""

from __future__ import annotations

from typing import Callable, Dict, Tuple, Union

Numero = Union[int, float]
"""Operando ou resultado numérico aceite por este módulo."""

Operacao = Callable[[Numero, Numero], Numero]
"""Assinatura de uma operação binária sobre dois operandos numéricos."""


def somar(a: Numero, b: Numero) -> Numero:
    """Devolve a soma de ``a`` com ``b``."""
    return a + b


def subtrair(a: Numero, b: Numero) -> Numero:
    """Devolve a diferença entre ``a`` e ``b``."""
    return a - b


def multiplicar(a: Numero, b: Numero) -> Numero:
    """Devolve o produto de ``a`` por ``b``."""
    return a * b


def dividir(a: Numero, b: Numero) -> Numero:
    """Devolve o quociente de ``a`` por ``b``.

    Levanta ``ZeroDivisionError`` quando ``b`` é zero; a apresentação da
    mensagem de erro é responsabilidade da camada de consola.
    """
    return a / b


OPERACOES: Dict[str, Operacao] = {
    "+": somar,
    "-": subtrair,
    "*": multiplicar,
    "/": dividir,
}
"""Dispatch entre operador textual e a função pura correspondente."""

OPERADORES_SUPORTADOS: Tuple[str, ...] = ("+", "-", "*", "/")
"""Operadores reconhecidos, pela ordem em que são apresentados ao utilizador."""


def obter_operacao(operador: str) -> Operacao:
    """Devolve a função associada a ``operador``.

    Um operador desconhecido nunca é resolvido silenciosamente: levanta
    ``ValueError`` com os operadores suportados, para que a camada de consola
    possa devolver uma mensagem de erro clara ao utilizador.
    """
    try:
        return OPERACOES[operador]
    except KeyError:
        suportados = ", ".join(OPERADORES_SUPORTADOS)
        raise ValueError(
            f"Operador desconhecido: {operador!r}. Operadores suportados: {suportados}"
        ) from None


def formatar_resultado(valor: Numero) -> str:
    """Converte ``valor`` para texto pronto a apresentar.

    Não aplica formatação além de omitir a parte fracionária quando o valor é
    inteiro (``35.0`` é apresentado como ``35``). Devolve texto e não escreve
    em ``stdout``, mantendo o módulo puro e testável.
    """
    if isinstance(valor, float) and valor.is_integer():
        return str(int(valor))
    return str(valor)
