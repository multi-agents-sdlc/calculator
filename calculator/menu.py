"""Interface de consola: menu, leitura de operandos e tratamento de erros.

A consola não contém regras aritméticas. Apenas orquestra:

1. apresentar o menu;
2. validar a opção escolhida;
3. ler e validar operandos (pedindo nova introdução em caso de erro);
4. executar a operação e apresentar o resultado;
5. voltar ao menu, garantindo que nenhum erro previsível encerra a aplicação.
"""

from typing import Callable, Optional

from .errors import CalculatorError, InvalidOperandError
from .operations import (
    EXIT_KEY,
    EXIT_LABEL,
    OPERATIONS,
    OPERATIONS_BY_KEY,
    Operation,
)
from .validation import format_number, parse_number, parse_option

Reader = Callable[[str], str]
Writer = Callable[[str], None]


class EndOfInput(EOFError):
    """A entrada padrão terminou (Ctrl+D ou pipe fechado)."""


def _default_reader(prompt: str) -> str:
    return input(prompt)


def _default_writer(text: str = "") -> None:
    print(text)


class CalculatorConsole:
    """Calculadora interativa executada sobre entrada/saída padrão."""

    MENU_HEADER = "=== Calculadora ==="
    OPTION_PROMPT = "Escolha uma opção (1-5): "
    OPERAND_PROMPT = "Introduza o {label}: "
    RESULT_TEMPLATE = "{left} {symbol} {right} = {result}"
    ERROR_PREFIX = "Erro: "
    EXIT_MESSAGE = "A encerrar a calculadora. Até breve!"
    END_OF_INPUT_MESSAGE = "Entrada terminada. A encerrar a calculadora."

    def __init__(
        self,
        read_line: Optional[Reader] = None,
        write: Optional[Writer] = None,
    ) -> None:
        self._read_line: Reader = (
            read_line if read_line is not None else _default_reader
        )
        self._write: Writer = write if write is not None else _default_writer

    # -- ciclo principal ---------------------------------------------------
    def run(self) -> int:
        """Executa a aplicação até à saída do utilizador. Devolve o exit code."""
        try:
            while True:
                if not self._handle_menu_iteration():
                    return 0
        except EndOfInput:
            self._write(self.END_OF_INPUT_MESSAGE)
            return 0

    def _handle_menu_iteration(self) -> bool:
        """Uma iteração do menu. Devolve ``False`` quando o utilizador sai."""
        self._show_menu()

        try:
            key = parse_option(self._read(self.OPTION_PROMPT))
        except CalculatorError as error:
            self._report(error)
            return True

        if key == EXIT_KEY:
            self._write(self.EXIT_MESSAGE)
            return False

        self._execute(OPERATIONS_BY_KEY[key])
        return True

    # -- operações ---------------------------------------------------------
    def _execute(self, operation: Operation) -> None:
        """Lê os operandos, calcula e apresenta o resultado.

        Qualquer erro previsível é apresentado ao utilizador e o controlo
        regressa ao menu em vez de encerrar a aplicação.
        """
        try:
            left = self._read_operand(operation.first_operand_label)
            right = self._read_operand(operation.second_operand_label)
            result = operation.compute(left, right)
        except CalculatorError as error:
            self._report(error)
            return

        self._write(
            self.RESULT_TEMPLATE.format(
                left=format_number(left),
                symbol=operation.symbol,
                right=format_number(right),
                result=format_number(result),
            )
        )

    def _read_operand(self, label: str):
        """Lê um operando, repetindo o pedido até obter um número válido."""
        while True:
            raw = self._read(self.OPERAND_PROMPT.format(label=label))
            try:
                return parse_number(raw)
            except InvalidOperandError as error:
                self._report(error)

    # -- apresentação e I/O ------------------------------------------------
    def _show_menu(self) -> None:
        self._write(self.MENU_HEADER)
        for operation in OPERATIONS:
            self._write(
                "{key} - {label}".format(key=operation.key, label=operation.label)
            )
        self._write("{key} - {label}".format(key=EXIT_KEY, label=EXIT_LABEL))

    def _report(self, error: CalculatorError) -> None:
        self._write(
            "{prefix}{message}".format(prefix=self.ERROR_PREFIX, message=error.message)
        )

    def _read(self, prompt: str) -> str:
        try:
            return self._read_line(prompt)
        except EOFError:
            raise EndOfInput() from None


def main(
    read_line: Optional[Reader] = None,
    write: Optional[Writer] = None,
) -> int:
    """Ponto de entrada testável da aplicação de consola."""
    return CalculatorConsole(read_line=read_line, write=write).run()


__all__ = ["CalculatorConsole", "EndOfInput", "main"]
