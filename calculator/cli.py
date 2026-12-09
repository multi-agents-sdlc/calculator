"""Menu de consola: liga a validação da entrada ao domínio da calculadora.

A leitura e a escrita são injectáveis (``input_fn``/``output_fn``) para que o
fluxo do menu possa ser testado sem depender do ``stdin``/``stdout`` reais.
"""

from __future__ import annotations

from typing import Callable, List, Optional

from .errors import CalculatorError, InvalidOperandError, InvalidOperationError
from .operations import Operation, apply, format_number
from .validation import EXIT_CHOICE, is_exit, parse_operand, validate_operation

InputFn = Callable[[str], str]
OutputFn = Callable[[str], None]

MENU_LINES = (
    "Escolha uma operação:",
    f"  1) {Operation.ADDITION.label} ({Operation.ADDITION.symbol})",
    f"  2) {Operation.SUBTRACTION.label} ({Operation.SUBTRACTION.symbol})",
    f"  3) {Operation.MULTIPLICATION.label} ({Operation.MULTIPLICATION.symbol})",
    f"  4) {Operation.DIVISION.label} ({Operation.DIVISION.symbol})",
    f"  {EXIT_CHOICE}) Sair",
)


class CalculatorCLI:
    """Aplicação de calculadora baseada apenas em entrada/saída padrão."""

    def __init__(
        self,
        input_fn: Optional[InputFn] = None,
        output_fn: Optional[OutputFn] = None,
    ) -> None:
        self._input_fn: InputFn = input_fn if input_fn is not None else input
        self._output_fn: OutputFn = output_fn if output_fn is not None else print

    # ------------------------------------------------------------------ API
    def run(self) -> int:
        """Corre o ciclo menu → operação → menu até o utilizador sair.

        O menu é reapresentado a cada iteração, incluindo depois de uma opção
        inválida ou de uma operação concluída.
        """
        while True:
            self._show_menu()

            raw = self._read("Opção: ")
            if raw is None:
                self._output_fn("")
                return 0

            if is_exit(raw):
                self._output_fn("A sair da calculadora. Até breve!")
                return 0

            try:
                operation = validate_operation(raw)
            except InvalidOperationError as exc:
                self._output_fn(f"Erro: {exc}")
                continue

            if not self._perform(operation):
                # Entrada terminada (EOF) a meio da operação: sair sem erro.
                return 0

    # ------------------------------------------------------------ internals
    def _show_menu(self) -> None:
        for line in MENU_LINES:
            self._output_fn(line)

    def _read(self, prompt: str) -> Optional[str]:
        """Lê uma linha, devolvendo ``None`` quando a entrada termina."""
        try:
            return self._input_fn(prompt)
        except (EOFError, KeyboardInterrupt):
            return None

    def _perform(self, operation: Operation) -> bool:
        """Executa uma operação. Devolve ``False`` se a entrada terminou."""
        left = self._read_operand("primeiro operando")
        if left is None:
            return False
        right = self._read_operand("segundo operando")
        if right is None:
            return False

        try:
            result = apply(operation, left, right)
        except CalculatorError as exc:
            self._output_fn(f"Erro: {exc}")
            return True

        self._output_fn(
            "Resultado: {left} {symbol} {right} = {result}".format(
                left=format_number(left),
                symbol=operation.symbol,
                right=format_number(right),
                result=format_number(result),
            )
        )
        return True

    def _read_operand(self, label: str) -> Optional[float]:
        """Pede um operando até obter um valor válido ou a entrada terminar."""
        while True:
            raw = self._read(f"Introduza o {label}: ")
            if raw is None:
                self._output_fn("")
                return None
            try:
                return parse_operand(raw, label=label)
            except InvalidOperandError as exc:
                self._output_fn(f"Erro: {exc}")


def main(argv: Optional[List[str]] = None) -> int:
    """Ponto de entrada da aplicação de consola."""
    del argv  # a aplicação não usa argumentos de linha de comando
    return CalculatorCLI().run()
