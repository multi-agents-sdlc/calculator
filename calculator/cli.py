"""Interface de consola: menu, leitura de entrada e apresentação de erros.

A aplicação funciona apenas com entrada e saída padrão, sem rede, base de dados
ou autenticação. Os fluxos de entrada/saída são injectáveis para permitir testar
o comportamento completo (incluindo erros) sem tocar em ``sys.stdin``/``stdout``.

Garantias de robustez:

* erros previsíveis (divisão por zero, operando inválido, opção inválida) nunca
  terminam a aplicação: é mostrada uma mensagem clara e o menu volta a aparecer;
* um operando inválido pede nova introdução sem perder o contexto da operação;
* EOF (Ctrl+D) e ``Ctrl+C`` encerram de forma limpa, sem stack trace.
"""

from __future__ import annotations

import sys
from typing import Optional, TextIO

from .errors import CalculatorError, InvalidOperandError, InvalidOptionError
from .operations import (
    EXIT_KEY,
    OPERATIONS,
    Operation,
    calculate,
    find_operation,
    format_number,
)
from .validation import parse_operand

MENU_TITLE = "===== Calculadora ====="
MENU_PROMPT = "Escolha uma opção: "
EXIT_LABEL = "Sair"
EXIT_MESSAGE = "A sair da calculadora. Até breve!"
EOF_MESSAGE = "Entrada terminada. A sair da calculadora."
INTERRUPT_MESSAGE = "Interrompido pelo utilizador. A sair da calculadora."
RETRY_MESSAGE = "Tente novamente."


class InputClosed(Exception):
    """Controlo interno: a entrada padrão terminou (EOF/Ctrl+D)."""


class CalculatorApp:
    """Aplicação de consola com menu aritmético e tratamento de erros."""

    def __init__(
        self,
        input_stream: TextIO | None = None,
        output_stream: TextIO | None = None,
    ) -> None:
        self._input: TextIO = input_stream if input_stream is not None else sys.stdin
        self._output: TextIO = output_stream if output_stream is not None else sys.stdout

    # ------------------------------------------------------------------ I/O
    def _write(self, message: str = "") -> None:
        self._output.write(message + "\n")
        self._output.flush()

    def _read_line(self, prompt: str) -> str:
        self._output.write(prompt)
        self._output.flush()
        line = self._input.readline()
        if not line:
            raise InputClosed()
        return line.strip()

    # ----------------------------------------------------------------- menu
    def menu_text(self) -> str:
        """Texto do menu, com todas as opções e a opção de saída."""
        lines = [MENU_TITLE]
        for operation in OPERATIONS:
            lines.append(f"  {operation.key} - {operation.label} ({operation.symbol})")
        lines.append(f"  {EXIT_KEY} - {EXIT_LABEL}")
        return "\n".join(lines)

    def show_menu(self) -> None:
        self._write(self.menu_text())

    def _select_operation(self, choice: str) -> Optional[Operation]:
        """Traduz a escolha do menu em operação; ``None`` significa sair."""
        normalized = (choice or "").strip()
        if normalized == EXIT_KEY:
            return None

        operation = find_operation(normalized)
        if operation is None:
            shown = normalized if normalized else "vazio"
            raise InvalidOptionError(
                f'Opção inválida: "{shown}". Escolha 1, 2, 3, 4 ou 5.'
            )
        return operation

    # ------------------------------------------------------------ execução
    def _prompt_operand(self, label: str) -> float:
        """Pede um operando e insiste enquanto a entrada for inválida."""
        while True:
            raw = self._read_line(f"{label}: ")
            try:
                return parse_operand(raw)
            except InvalidOperandError as error:
                self._write(f"Erro: {error.message}")
                self._write(RETRY_MESSAGE)

    def _execute(self, operation: Operation) -> None:
        left = self._prompt_operand(f"Primeiro número para {operation.label}")
        right = self._prompt_operand(f"Segundo número para {operation.label}")
        result = calculate(operation, left, right)
        self._write(
            "Resultado: "
            f"{format_number(left)} {operation.symbol} "
            f"{format_number(right)} = {format_number(result)}"
        )

    def _handle_choice(self) -> bool:
        """Executa um ciclo do menu. Devolve ``False`` quando o utilizador sai."""
        try:
            choice = self._read_line(MENU_PROMPT)
        except InputClosed:
            self._write()
            self._write(EOF_MESSAGE)
            return False

        try:
            operation = self._select_operation(choice)
        except CalculatorError as error:
            self._write(f"Erro: {error.message}")
            self.show_menu()
            return True

        if operation is None:
            self._write(EXIT_MESSAGE)
            return False

        try:
            self._execute(operation)
        except InputClosed:
            self._write()
            self._write(EOF_MESSAGE)
            return False
        except CalculatorError as error:
            # Erro previsível (ex.: divisão por zero): informa e mantém-se viva.
            self._write(f"Erro: {error.message}")

        self.show_menu()
        return True

    def run(self) -> int:
        """Corre o ciclo do menu até à saída do utilizador. Devolve o exit code."""
        self.show_menu()
        try:
            while True:
                if not self._handle_choice():
                    return 0
        except KeyboardInterrupt:
            self._write()
            self._write(INTERRUPT_MESSAGE)
            return 130


def main(
    input_stream: TextIO | None = None,
    output_stream: TextIO | None = None,
) -> int:
    """Ponto de entrada programático da aplicação de consola."""
    return CalculatorApp(input_stream, output_stream).run()
