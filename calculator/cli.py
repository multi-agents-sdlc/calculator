"""Interface de consola da calculadora.

A interface apenas lê linhas de ``stdin``, delega o cálculo em
:mod:`calculator.engine` e escreve em ``stdout``. As funções de I/O são
injetáveis para permitir testes determinísticos sem tocar no terminal.

Comportamento garantido:

* o menu apresenta adição, subtração, multiplicação, divisão e saída;
* após cada operação (ou opção inválida) o menu volta a ser mostrado;
* operandos não numéricos são rejeitados e pedidos novamente;
* divisão por zero apresenta erro claro e mantém a aplicação ativa;
* a opção de saída (ou o fim do input) termina sem erro.
"""

from __future__ import annotations

from decimal import Decimal
from typing import Callable, List, Optional, Sequence, Tuple

from .engine import (
    CalculationError,
    DivisionByZeroError,
    InvalidOperandError,
    OPERATION_LABELS,
    Operation,
    calculate,
    format_result,
    parse_operand,
)

__all__ = [
    "MENU_OPTIONS",
    "MENU_PROMPT",
    "EXIT_OPTION",
    "build_menu",
    "CalculatorApp",
    "main",
]

#: Código de saída devolvido quando a aplicação termina normalmente.
EXIT_OK = 0

EXIT_OPTION = "0"
MENU_PROMPT = "Escolha uma opção: "
FIRST_OPERAND_PROMPT = "Primeiro número: "
SECOND_OPERAND_PROMPT = "Segundo número: "
INVALID_INPUT_HINT = "Introduza um número válido (ex.: 12, 3.5 ou -7)."

#: (tecla, rótulo, operação). ``None`` marca a opção de saída.
MENU_OPTIONS: Tuple[Tuple[str, str, Optional[Operation]], ...] = (
    ("1", OPERATION_LABELS[Operation.ADD], Operation.ADD),
    ("2", OPERATION_LABELS[Operation.SUBTRACT], Operation.SUBTRACT),
    ("3", OPERATION_LABELS[Operation.MULTIPLY], Operation.MULTIPLY),
    ("4", OPERATION_LABELS[Operation.DIVIDE], Operation.DIVIDE),
    (EXIT_OPTION, "Sair", None),
)


class _InputClosed(Exception):
    """Sinaliza fim de input (EOF) para terminar o ciclo principal."""


def build_menu() -> str:
    """Constrói o texto do menu apresentado no arranque e após cada ação."""

    lines: List[str] = ["=== Calculadora ===", "Selecione uma operação:"]
    for key, label, _operation in MENU_OPTIONS:
        lines.append(f"  {key} - {label}")
    return "\n".join(lines)


class CalculatorApp:
    """Aplicação de consola reutilizável e testável."""

    def __init__(
        self,
        read_input: Callable[[str], str] = input,
        write_output: Callable[[str], None] = print,
    ) -> None:
        self._read_input = read_input
        self._write_output = write_output
        self._running = False

    # ------------------------------------------------------------------ API

    def run(self) -> int:
        """Executa o ciclo menu → operação → menu até à saída."""

        self._running = True
        self._show_menu()
        try:
            while self._running:
                self._handle_choice(self._read(MENU_PROMPT))
        except _InputClosed:
            # Fim de input equivale a saída limpa, sem operações pendentes.
            self._running = False
        return EXIT_OK

    # ------------------------------------------------------------- interno

    def _show_menu(self) -> None:
        self._write_output(build_menu())

    def _read(self, prompt: str) -> str:
        try:
            return self._read_input(prompt)
        except EOFError:
            raise _InputClosed() from None

    def _handle_choice(self, raw: str) -> None:
        choice = raw.strip()
        for key, label, operation in MENU_OPTIONS:
            if choice != key:
                continue
            if operation is None:
                self._write_output("A sair da calculadora. Até breve!")
                self._running = False
                return
            self._run_operation(operation, label)
            if self._running:
                self._show_menu()
            return
        self._report_invalid_option(raw)

    def _report_invalid_option(self, raw: str) -> None:
        shown = raw.strip() or "<vazio>"
        self._write_output(
            f"Opção inválida: '{shown}'. Escolha uma das opções do menu."
        )
        self._show_menu()

    def _run_operation(self, operation: Operation, label: str) -> None:
        left = self._read_operand(FIRST_OPERAND_PROMPT)
        right = self._read_operand(SECOND_OPERAND_PROMPT)

        try:
            result = calculate(operation, left, right)
        except DivisionByZeroError as error:
            self._write_output(f"Erro: {error} A operação não foi realizada.")
            return
        except CalculationError as error:
            self._write_output(f"Erro: {error}")
            return

        self._write_output(f"Resultado ({label.lower()}): {format_result(result)}")

    def _read_operand(self, prompt: str) -> Decimal:
        while True:
            raw = self._read(prompt)
            try:
                return parse_operand(raw)
            except InvalidOperandError:
                shown = raw.strip() or "<vazio>"
                self._write_output(
                    f"Entrada inválida: '{shown}'. {INVALID_INPUT_HINT}"
                )


def main(argv: Optional[Sequence[str]] = None) -> int:
    """Entry point da aplicação de consola (sem argumentos)."""

    del argv  # A aplicação não requer configuração externa.
    return CalculatorApp().run()


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())
