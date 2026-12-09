"""Aplicação de consola: menu, leitura de operandos e apresentação de resultados.

A aplicação funciona apenas com entrada e saída padrão (``stdin``/``stdout``),
mas ambas são injetáveis no construtor de :class:`ConsoleCalculator`, o que
permite testar o fluxo completo sem interação humana.
"""

from __future__ import annotations

import sys
from typing import Callable, Dict, Optional, Sequence, TextIO, Tuple

from calculator import (
    DivisionByZeroError,
    InvalidOperandError,
    Number,
    add,
    divide,
    format_number,
    multiply,
    parse_number,
    subtract,
)

MENU_TITLE = "=== Calculadora ==="

MENU_ITEMS: Tuple[Tuple[str, str], ...] = (
    ("1", "Adição"),
    ("2", "Subtração"),
    ("3", "Multiplicação"),
    ("4", "Divisão"),
    ("0", "Sair"),
)

EXIT_CHOICE = "0"

OPERATIONS: Dict[str, Tuple[str, Callable[[Number, Number], Number]]] = {
    "1": ("Adição", add),
    "2": ("Subtração", subtract),
    "3": ("Multiplicação", multiply),
    "4": ("Divisão", divide),
}

EXIT_MESSAGE = "A sair. Até breve!"
END_OF_INPUT_MESSAGE = "Entrada terminada. A sair."


class _EndOfInput(Exception):
    """Sinaliza fim de entrada (EOF) na consola."""


class ConsoleCalculator:
    """Loop principal da calculadora de consola."""

    def __init__(
        self,
        input_stream: Optional[TextIO] = None,
        output_stream: Optional[TextIO] = None,
    ) -> None:
        self._input = input_stream if input_stream is not None else sys.stdin
        self._output = output_stream if output_stream is not None else sys.stdout

    # ------------------------------------------------------------------
    # Entrada/saída
    # ------------------------------------------------------------------
    def _write_line(self, message: str) -> None:
        self._output.write(message + "\n")

    def _read_line(self, prompt: str) -> str:
        self._output.write(prompt)
        self._output.flush()
        line = self._input.readline()
        if line == "":
            raise _EndOfInput
        return line.strip()

    def render_menu(self) -> None:
        self._write_line(MENU_TITLE)
        for key, label in MENU_ITEMS:
            self._write_line(f"  {key} - {label}")

    # ------------------------------------------------------------------
    # Fluxo principal
    # ------------------------------------------------------------------
    def run(self) -> int:
        """Corre o menu até à saída do utilizador ou ao fim da entrada."""
        try:
            while True:
                self.render_menu()
                choice = self._read_line("Opção: ")

                if choice == EXIT_CHOICE:
                    self._write_line(EXIT_MESSAGE)
                    return 0

                operation = OPERATIONS.get(choice)
                if operation is None:
                    self._write_line(
                        f"Opção inválida: '{choice}'. "
                        "Escolha uma opção do menu."
                    )
                    continue

                self._run_operation(operation)
        except _EndOfInput:
            self._write_line("")
            self._write_line(END_OF_INPUT_MESSAGE)
            return 0

    def _run_operation(
        self,
        operation: Tuple[str, Callable[[Number, Number], Number]],
    ) -> None:
        """Lê dois operandos, executa a operação e mostra o resultado."""
        first = self._read_operand("Primeiro número: ")
        second = self._read_operand("Segundo número: ")

        try:
            result = operation[1](first, second)
        except DivisionByZeroError as error:
            self._write_line(f"Erro: {error}. A aplicação continua ativa.")
            return
        except InvalidOperandError as error:
            self._write_line(f"Erro: {error}.")
            return

        self._write_line(f"Resultado: {format_number(result)}")

    def _read_operand(self, prompt: str) -> Number:
        """Pede um número, insistindo até receber uma entrada válida."""
        while True:
            raw = self._read_line(prompt)
            try:
                return parse_number(raw)
            except InvalidOperandError as error:
                self._write_line(
                    f"Entrada inválida: {error}. Tente novamente."
                )


def main(argv: Optional[Sequence[str]] = None) -> int:
    """Ponto de entrada da aplicação (apenas ``stdin``/``stdout``)."""
    return ConsoleCalculator().run()


if __name__ == "__main__":  # pragma: no cover
    sys.exit(main())
