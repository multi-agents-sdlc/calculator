"""Ponto de entrada da aplicação: ``python -m calculadora``.

O ciclo REPL, o parsing e a validação de expressões são tratados numa task
seguinte (fora do âmbito desta subtask). Aqui apenas se garante que o pacote é
executável e que a aplicação termina com código de saída ``0``.
"""

from __future__ import annotations

from .operacoes import OPERADORES_SUPORTADOS

MENSAGEM_REPL_PENDENTE = (
    "Calculadora aritmética ({operadores}). "
    "A interface interativa de consola será disponibilizada na task de REPL."
)


def main() -> int:
    """Arranca a aplicação e devolve o código de saída do processo."""
    print(MENSAGEM_REPL_PENDENTE.format(operadores=", ".join(OPERADORES_SUPORTADOS)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
