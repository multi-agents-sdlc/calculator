"""Interação de consola da calculadora.

Este módulo isola toda a comunicação com o utilizador (stdin/stdout/stderr) e
não contém lógica aritmética: as operações são delegadas em
:mod:`calculadora.operacoes`.
"""

from __future__ import annotations

from typing import Callable, Dict, Optional, Sequence

from calculadora import operacoes

#: Símbolos aceites para a operação, mapeados na respetiva função de domínio.
OPERACOES_SUPORTADAS: Dict[str, Callable[[operacoes.Numero, operacoes.Numero], operacoes.Numero]] = {
    "+": operacoes.somar,
    "-": operacoes.subtrair,
    "*": operacoes.multiplicar,
    "/": operacoes.dividir,
}

#: Comandos documentados que terminam a aplicação com exit code 0.
COMANDOS_SAIDA = ("q", "exit", "sair")

MENSAGEM_BOAS_VINDAS = "Calculadora de consola"
MENSAGEM_PROMPT_PROVISORIO = (
    "Prompt provisório: indique dois números e uma operação entre "
    f"{', '.join(OPERACOES_SUPORTADAS)}."
)
MENSAGEM_AJUDA_SAIDA = f"Para sair escreva {', '.join(COMANDOS_SAIDA)}."


def main(argv: Optional[Sequence[str]] = None) -> int:
    """Ponto de entrada da CLI. Devolve o exit code do processo.

    Nesta fase a aplicação apenas apresenta a mensagem e o prompt inicial; o
    loop interativo e as operações são entregues nas tarefas seguintes.
    """
    # Ainda não existem argumentos de linha de comando suportados; o parâmetro
    # fica na assinatura para permitir testes e evolução sem quebrar chamadores.
    del argv

    print(MENSAGEM_BOAS_VINDAS)
    print(MENSAGEM_PROMPT_PROVISORIO)
    print(MENSAGEM_AJUDA_SAIDA)
    return 0
