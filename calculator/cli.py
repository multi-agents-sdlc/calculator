"""Interface de consola da calculadora.

A leitura e a escrita são injetáveis para permitir testes sem ``stdin``
real. O ciclo principal apresenta o menu, valida a escolha, valida os
operandos, apresenta o resultado ou o erro e regressa sempre ao menu até
o utilizador escolher a opção de saída.
"""

from __future__ import annotations

from decimal import Decimal
from typing import Callable, List, Optional

from calculator.errors import DivisionByZeroError, InvalidOperandError, InvalidOperatorError
from calculator.operations import calculate, format_number
from calculator.validation import Operation, parse_operand, parse_operation

MENU_HEADER = "--- Calculadora ---"
MENU_LINES: List[str] = [
    MENU_HEADER,
    "1) Adição (+)",
    "2) Subtração (-)",
    "3) Multiplicação (*)",
    "4) Divisão (/)",
    "5) Sair",
]
MENU_TEXT = "\n".join(MENU_LINES)

PROMPT_OPTION = "Escolha uma opção: "
PROMPT_FIRST_OPERAND = "Primeiro operando: "
PROMPT_SECOND_OPERAND = "Segundo operando: "

EXIT_MESSAGE = "A sair da calculadora. Até breve!"
STREAM_CLOSED_MESSAGE = "Entrada terminada. A sair da calculadora."


class CalculatorApp:
    """Aplicação de consola: menu, validação, cálculo e saída."""

    def __init__(
        self,
        read_input: Optional[Callable[[str], str]] = None,
        write_output: Optional[Callable[[str], None]] = None,
    ) -> None:
        self._read_input: Callable[[str], str] = read_input if read_input is not None else input
        self._write_output: Callable[[str], None] = (
            write_output if write_output is not None else print
        )

    def run(self) -> int:
        """Executa o ciclo do menu até à saída.

        Returns:
            0 quando a aplicação termina por escolha do utilizador ou por
            fim da entrada padrão.
        """
        while True:
            self._write_output(MENU_TEXT)

            raw_choice = self._read_line(PROMPT_OPTION)
            if raw_choice is None:
                self._write_output(STREAM_CLOSED_MESSAGE)
                return 0

            try:
                operation = parse_operation(raw_choice)
            except InvalidOperatorError as error:
                self._write_output(str(error))
                continue

            if operation is None:
                self._write_output(EXIT_MESSAGE)
                return 0

            if not self._run_operation(operation):
                return 0

    def _run_operation(self, operation: Operation) -> bool:
        """Pede os operandos, calcula e mostra o resultado.

        Returns:
            ``True`` para regressar ao menu, ``False`` se a entrada padrão
            terminou a meio da operação.
        """
        left = self._read_operand(PROMPT_FIRST_OPERAND)
        if left is None:
            self._write_output(STREAM_CLOSED_MESSAGE)
            return False

        right = self._read_operand(PROMPT_SECOND_OPERAND)
        if right is None:
            self._write_output(STREAM_CLOSED_MESSAGE)
            return False

        try:
            result = calculate(operation, left, right)
        except DivisionByZeroError as error:
            self._write_output(str(error))
            return True

        self._write_output(
            f"Resultado: {format_number(left)} {operation.symbol} "
            f"{format_number(right)} = {format_number(result)}"
        )
        return True

    def _read_operand(self, prompt: str) -> Optional[Decimal]:
        """Lê operandos até obter um número válido, ou ``None`` no fim da entrada."""
        while True:
            raw = self._read_line(prompt)
            if raw is None:
                return None

            try:
                return parse_operand(raw)
            except InvalidOperandError as error:
                self._write_output(str(error))
                # Repete o mesmo prompt: o utilizador corrige a entrada.

    def _read_line(self, prompt: str) -> Optional[str]:
        """Lê uma linha, devolvendo ``None`` no fim da entrada ou Ctrl+C."""
        try:
            return self._read_input(prompt)
        except (EOFError, KeyboardInterrupt):
            self._write_output("")
            return None
