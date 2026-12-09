"""Menu e ciclo de execução da calculadora de consola.

Ponto de entrada da aplicação interativa. Apenas usa entrada e saída
padrão: não depende de base de dados, rede ou autenticação. A leitura e a
escrita são injetáveis (`read_line`/`write_line`) para permitir testes
determinísticos sem manipular `sys.stdin`/`sys.stdout`.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable, Dict, List, Mapping, Optional

from . import engine
from .engine import DivisionByZeroError
from .validation import InvalidOperandError, parse_operand

#: Tecla que termina a aplicação.
EXIT_KEY = "5"

MENU_TITLE = "===== Calculadora ====="
PROMPT_CHOICE = "Escolha uma opção: "
PROMPT_FIRST_OPERAND = "Introduza o primeiro número: "
PROMPT_SECOND_OPERAND = "Introduza o segundo número: "

MSG_INVALID_OPTION = "Opção inválida: '{choice}'. Escolha uma opção do menu."
MSG_INVALID_OPERAND = (
    "Entrada inválida: '{value}' não é um número válido. Tente novamente."
)
MSG_DIVISION_BY_ZERO = (
    "Erro: não é possível dividir por zero. A operação foi cancelada."
)
MSG_EXIT = "A sair da calculadora. Até breve!"

ReadLine = Callable[[str], str]
WriteLine = Callable[[str], None]


@dataclass(frozen=True)
class Operation:
    """Operação apresentada no menu e delegação para o motor de cálculo."""

    key: str
    label: str
    symbol: str
    apply: Callable[[float, float], float]


#: Operações disponíveis, indexadas pela tecla do menu.
MENU_OPERATIONS: Dict[str, Operation] = {
    "1": Operation(key="1", label="Adição", symbol="+", apply=engine.add),
    "2": Operation(key="2", label="Subtração", symbol="-", apply=engine.subtract),
    "3": Operation(key="3", label="Multiplicação", symbol="×", apply=engine.multiply),
    "4": Operation(key="4", label="Divisão", symbol="÷", apply=engine.divide),
}


def format_number(value: float) -> str:
    """Formata um número para apresentação na consola.

    Inteiros exactos são apresentados sem casas decimais e os restantes
    valores são arredondados a 12 algarismos significativos, evitando
    ruído de vírgula flutuante (por exemplo ``0.1 + 0.2``).
    """
    number = float(value)
    if number.is_integer() and abs(number) < 1e16:
        return str(int(number))
    return f"{number:.12g}"


def build_menu(
    operations: Optional[Mapping[str, Operation]] = None,
    exit_key: str = EXIT_KEY,
) -> List[str]:
    """Constrói as linhas do menu apresentado ao utilizador."""
    operations = MENU_OPERATIONS if operations is None else operations
    lines = [MENU_TITLE]
    for key in sorted(operations):
        operation = operations[key]
        lines.append(f"  {key}) {operation.label} ({operation.symbol})")
    lines.append(f"  {exit_key}) Sair")
    return lines


def format_result(
    operation: Operation,
    first: float,
    second: float,
    result: float,
) -> str:
    """Compõe a linha de resultado, por exemplo ``2 + 3 = 5``."""
    return (
        f"{format_number(first)} {operation.symbol} "
        f"{format_number(second)} = {format_number(result)}"
    )


def _stdin_reader(prompt: str) -> str:
    return input(prompt)


def _stdout_writer(line: str) -> None:
    print(line)


class CalculatorConsole:
    """Ciclo de execução do menu até o utilizador escolher sair."""

    def __init__(
        self,
        read_line: Optional[ReadLine] = None,
        write_line: Optional[WriteLine] = None,
        operations: Optional[Mapping[str, Operation]] = None,
        exit_key: str = EXIT_KEY,
    ) -> None:
        self._read_line: ReadLine = read_line or _stdin_reader
        self._write_line: WriteLine = write_line or _stdout_writer
        self._operations: Dict[str, Operation] = dict(
            MENU_OPERATIONS if operations is None else operations
        )
        self._exit_key = exit_key

    # ------------------------------------------------------------------
    # Ciclo principal
    # ------------------------------------------------------------------
    def run(self) -> int:
        """Apresenta o menu e executa operações até o utilizador sair.

        Devolve sempre ``0``: terminar por escolha do utilizador ou por
        fim da entrada (EOF) não é um erro da aplicação.
        """
        while True:
            self._show_menu()
            try:
                choice = self._read_choice()
                if choice == self._exit_key:
                    self._write_line(MSG_EXIT)
                    return 0
                operation = self._operations.get(choice)
                if operation is None:
                    self._write_line(MSG_INVALID_OPTION.format(choice=choice))
                    continue
                self._run_operation(operation)
            except EOFError:
                # Entrada terminada: sair sem erro e sem operações pendentes.
                self._write_line(MSG_EXIT)
                return 0

    def _show_menu(self) -> None:
        for line in build_menu(self._operations, self._exit_key):
            self._write_line(line)

    def _read_choice(self) -> str:
        return (self._read_line(PROMPT_CHOICE) or "").strip()

    # ------------------------------------------------------------------
    # Operação individual
    # ------------------------------------------------------------------
    def _run_operation(self, operation: Operation) -> None:
        first = self._read_operand(PROMPT_FIRST_OPERAND)
        second = self._read_operand(PROMPT_SECOND_OPERAND)
        try:
            result = operation.apply(first, second)
        except DivisionByZeroError:
            self._write_line(MSG_DIVISION_BY_ZERO)
            return
        self._write_line(format_result(operation, first, second, result))

    def _read_operand(self, prompt: str) -> float:
        """Lê um operando, repetindo o pedido enquanto a entrada for inválida."""
        while True:
            raw = self._read_line(prompt)
            try:
                return parse_operand(raw)
            except InvalidOperandError:
                self._write_line(MSG_INVALID_OPERAND.format(value=str(raw).strip()))


def main() -> int:
    """Ponto de entrada da aplicação de consola."""
    return CalculatorConsole().run()
