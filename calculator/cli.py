"""Ciclo principal de interação da calculadora em consola.

A camada de apresentação apenas lê opções/operandos, delega o cálculo no
domínio (:mod:`calculator.operations`) e traduz erros de domínio em mensagens
compreensíveis. Nenhuma falha esperada deve terminar a aplicação: só a opção
de saída (ou o fim do input) encerra o ciclo.
"""

from __future__ import annotations

from typing import Callable, Optional, Sequence

from .errors import DivisionByZeroError, InvalidNumberError
from .operations import EXIT_KEY, EXIT_LABEL, OPERATIONS, Operation, get_operation, is_exit_option
from .parsing import format_number, parse_number

PROMPT_MENU = "Escolha uma opção: "
PROMPT_OPERAND = "Introduz o {ordinal} operando: "
ORDINALS: tuple[str, ...] = ("primeiro", "segundo")

FAREWELL = "A calculadora foi encerrada."
EOF_MESSAGE = "Entrada terminada. A calculadora foi encerrada."
INTERRUPT_MESSAGE = "Interrupção recebida. A calculadora foi encerrada."
UNKNOWN_OPTION = "Opção inválida: {value!r}. Escolhe uma opção entre 1 e 5."


class _EndOfInput(Exception):
    """Sinaliza que o input do utilizador terminou (``EOFError``)."""


def render_menu() -> str:
    """Constrói o texto do menu com todas as opções disponíveis."""
    lines = ["", "=== Calculadora ==="]
    for operation in OPERATIONS:
        lines.append(f"  {operation.key}) {operation.label} ({operation.symbol})")
    lines.append(f"  {EXIT_KEY}) {EXIT_LABEL}")
    lines.append("")
    return "\n".join(lines)


class ConsoleCalculator:
    """Aplicação de consola: menu, leitura de operandos e execução."""

    def __init__(
        self,
        input_fn: Callable[[str], str] = input,
        output_fn: Callable[[str], None] = print,
    ) -> None:
        self._input = input_fn
        self._output = output_fn

    def run(self) -> int:
        """Corre o ciclo de interação e devolve o código de saída do processo."""
        try:
            while True:
                self._output(render_menu())
                choice = self._read(PROMPT_MENU)

                if is_exit_option(choice):
                    self._output(FAREWELL)
                    return 0

                operation = get_operation(choice)
                if operation is None:
                    self._output(UNKNOWN_OPTION.format(value=choice.strip()))
                    continue

                self._perform(operation)
        except _EndOfInput:
            self._output(EOF_MESSAGE)
            return 0
        except KeyboardInterrupt:
            self._output(INTERRUPT_MESSAGE)
            return 0

    def _perform(self, operation: Operation) -> None:
        """Pede dois operandos e apresenta o resultado, ou o erro associado."""
        operands: list[float] = []
        for ordinal in ORDINALS:
            raw = self._read(PROMPT_OPERAND.format(ordinal=ordinal))
            try:
                operands.append(parse_number(raw))
            except InvalidNumberError as error:
                self._output(str(error))
                return

        left, right = operands[0], operands[1]
        try:
            result = operation.compute(left, right)
        except DivisionByZeroError as error:
            self._output(str(error))
            return

        self._output(
            f"{format_number(left)} {operation.symbol} "
            f"{format_number(right)} = {format_number(result)}"
        )

    def _read(self, prompt: str) -> str:
        """Lê uma linha do utilizador, convertendo ``EOFError`` em paragem limpa."""
        try:
            return self._input(prompt)
        except EOFError as exc:  # stdin fechado (ex.: pipe ou Ctrl-D)
            raise _EndOfInput() from exc


def main(argv: Optional[Sequence[str]] = None) -> int:
    """Ponto de entrada: arranca a calculadora de consola."""
    return ConsoleCalculator().run()
