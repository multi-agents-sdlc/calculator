"""Calculadora de consola: menu e ciclo de execução."""

from __future__ import annotations

from calculator.console import ConsoleIO
from calculator.engine import (
    OPERATIONS,
    DivisionByZeroError,
    Operation,
    format_number,
)
from calculator.validation import InvalidNumberError, parse_number

MENU_TITLE = "=== Calculadora ==="
EXIT_KEY = "5"
EXIT_LABEL = "Sair"
CHOICE_PROMPT = "Escolha uma opção: "
FIRST_OPERAND_PROMPT = "Introduza o primeiro número: "
SECOND_OPERAND_PROMPT = "Introduza o segundo número: "
INVALID_OPTION_MESSAGE = "Opção inválida: escolha uma opção entre 1 e 5."
EXIT_MESSAGE = "Aplicação terminada."


def render_menu() -> str:
    """Devolve o menu completo como um único bloco de texto."""
    lines = [MENU_TITLE]
    for key, operation in OPERATIONS.items():
        lines.append(f"{key} - {operation.label}")
    lines.append(f"{EXIT_KEY} - {EXIT_LABEL}")
    return "\n".join(lines)


class ConsoleCalculator:
    """Ciclo de execução: menu -> operação -> resultado -> menu.

    A instância não conhece ``input``/``print``; recebe uma implementação de
    :class:`calculator.console.ConsoleIO`, o que torna o comportamento
    testável sem abrir processos nem redirecionar ``stdin``.
    """

    def __init__(self, console: ConsoleIO) -> None:
        self._console = console
        self._finished = False

    @property
    def finished(self) -> bool:
        """Indica se o ciclo de execução já terminou."""
        return self._finished

    def run(self) -> int:
        """Executa o menu até o utilizador escolher sair.

        Devolve sempre ``0``: a saída explícita, o fim de ``stdin`` (EOF) e
        ``Ctrl+C`` são terminações normais, nunca erros.
        """
        while not self._finished:
            self._console.write_line(render_menu())
            try:
                choice = self._console.read_line(CHOICE_PROMPT)
                self._handle_choice(choice)
            except (EOFError, KeyboardInterrupt):
                self._finish()
        return 0

    def _finish(self) -> None:
        if not self._finished:
            self._finished = True
            self._console.write_line(EXIT_MESSAGE)

    def _handle_choice(self, raw_choice: str) -> None:
        choice = (raw_choice or "").strip()
        if choice == EXIT_KEY:
            self._finish()
            return

        operation = OPERATIONS.get(choice)
        if operation is None:
            self._console.write_line(INVALID_OPTION_MESSAGE)
            return

        self._execute(operation)

    def _execute(self, operation: Operation) -> None:
        left = self._read_operand(FIRST_OPERAND_PROMPT)
        right = self._read_operand(SECOND_OPERAND_PROMPT)
        try:
            result = operation.compute(left, right)
        except DivisionByZeroError as error:
            self._console.write_line(str(error))
            return
        self._console.write_line(f"Resultado: {format_number(result)}")

    def _read_operand(self, prompt: str) -> float:
        """Insiste na leitura até obter um número válido."""
        while True:
            raw = self._console.read_line(prompt)
            try:
                return parse_number(raw)
            except InvalidNumberError as error:
                self._console.write_line(str(error))


__all__ = [
    "CHOICE_PROMPT",
    "EXIT_KEY",
    "EXIT_LABEL",
    "EXIT_MESSAGE",
    "FIRST_OPERAND_PROMPT",
    "INVALID_OPTION_MESSAGE",
    "MENU_TITLE",
    "SECOND_OPERAND_PROMPT",
    "ConsoleCalculator",
    "render_menu",
]
