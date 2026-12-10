"""Camada de linha de comandos (CLI) da calculadora.

Responsabilidades desta camada:

- apresentar a mensagem inicial;
- ler as expressões introduzidas pelo utilizador;
- delegar o parsing em :mod:`calculator.parser` e o cálculo em
  :mod:`calculator.operations`;
- apresentar o resultado ou uma mensagem de erro legível.

Nesta tarefa apenas o arranque está implementado: o ciclo interativo, o
tratamento de erros e os comandos de saída (``sair``, ``q``, EOF) fazem parte
da tarefa seguinte.
"""

from __future__ import annotations

import sys
from typing import Optional, TextIO

PROGRAM_NAME = "calculadora"
WELCOME_MESSAGE = (
    f"Bem-vindo à {PROGRAM_NAME} de consola. "
    "Escreve uma expressão (ex.: 2 + 3) ou 'sair' para terminar."
)


def run(stdout: Optional[TextIO] = None) -> int:
    """Arranca a aplicação e devolve o código de saída do processo (``0`` = sucesso).

    ``stdout`` permite substituir o destino da mensagem inicial em testes.
    """
    stream = sys.stdout if stdout is None else stdout
    print(WELCOME_MESSAGE, file=stream)
    return 0
