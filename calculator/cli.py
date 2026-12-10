"""Ciclo de interação com o utilizador (interface de linha de comandos).

Este módulo é o destino da delegação feita por ``main.py``. Nesta fase expõe
apenas o arranque da aplicação, com a mensagem inicial; o ciclo interativo de
leitura de expressões será adicionado numa tarefa seguinte.
"""
from __future__ import annotations

import sys
from typing import Optional, TextIO

WELCOME_MESSAGE = "Calculadora de consola. Exemplo de expressão: 2 + 3"


def run(stdout: Optional[TextIO] = None) -> int:
    """Arranca a aplicação e devolve o código de saída do processo.

    Args:
        stdout: fluxo de saída a utilizar. Por omissão usa ``sys.stdout``;
            é injetável para permitir testes sem capturar o terminal.

    Returns:
        ``0`` quando o arranque é concluído com sucesso.
    """
    stream = sys.stdout if stdout is None else stdout

    print(WELCOME_MESSAGE, file=stream)

    return 0
