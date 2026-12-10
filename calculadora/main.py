"""Ponto de entrada da aplicação de consola da calculadora.

Este módulo define o contrato de arranque comum a ``python -m calculadora`` e
``python main.py`` e o esqueleto do menu interativo.

A lógica de cálculo, a leitura dos operandos e a validação de entrada são
implementadas em tarefas seguintes; nesta iteração apenas o menu, a opção de
saída e as mensagens de opção inválida estão definidos.
"""

from __future__ import annotations

import sys
from collections.abc import Callable, Sequence

EXIT_OK = 0

#: Opção de menu que termina a aplicação.
EXIT_OPTION = "0"

PROMPT = "Escolha uma opção: "
EXIT_MESSAGE = "A sair."

#: Menu apresentado ao utilizador. A ordem de declaração é a ordem mostrada.
MENU_OPTIONS: dict[str, str] = {
    "1": "Adição",
    "2": "Subtração",
    "3": "Multiplicação",
    "4": "Divisão",
    "0": "Sair",
}

#: Opções que correspondem a uma operação aritmética.
OPERATION_OPTIONS: tuple[str, ...] = tuple(
    code for code in MENU_OPTIONS if code != EXIT_OPTION
)

Reader = Callable[[str], str]
Writer = Callable[[str], None]


def render_menu(write: Writer = print) -> None:
    """Escreve o menu com as operações disponíveis e a opção de saída."""
    write("=== Calculadora ===")
    for code, label in MENU_OPTIONS.items():
        write(f"  {code}) {label}")
    write("")


def operation_message(code: str) -> str:
    """Mensagem devolvida quando uma operação válida é escolhida."""
    return (
        f"Opção '{code}) {MENU_OPTIONS[code]}' selecionada. "
        "Cálculo ainda não implementado nesta iteração."
    )


def invalid_option_message(choice: str) -> str:
    """Mensagem devolvida quando a opção submetida não existe no menu."""
    shown = f"'{choice}'" if choice else "vazio"
    allowed = ", ".join(MENU_OPTIONS)
    return f"Opção inválida: {shown}. Escolha uma das opções: {allowed}."


def run(read: Reader = input, write: Writer = print) -> int:
    """Corre o ciclo do menu até o utilizador escolher sair.

    Devolve o código de saída do processo (``0`` quando a saída é pedida pelo
    utilizador ou quando a entrada termina).
    """
    while True:
        render_menu(write)
        try:
            raw_choice = read(PROMPT)
        except (EOFError, KeyboardInterrupt):
            write("")
            write(EXIT_MESSAGE)
            return EXIT_OK

        choice = raw_choice.strip()

        if choice == EXIT_OPTION:
            write(EXIT_MESSAGE)
            return EXIT_OK

        if choice not in OPERATION_OPTIONS:
            write(invalid_option_message(choice))
            continue

        write(operation_message(choice))


def main(argv: Sequence[str] | None = None) -> int:
    """Ponto de entrada da aplicação.

    ``argv`` é aceite para simetria com um ponto de entrada de linha de
    comandos; nesta iteração os argumentos não alteram o comportamento.
    """
    _ = argv
    return run(read=input, write=print)


if __name__ == "__main__":  # pragma: no cover - via `python -m calculadora.main`
    sys.exit(main(sys.argv[1:]))
