"""Calculadora de consola baseada em menu.

Execução:
    python3 calculator.py

Não requer base de dados, rede, autenticação ou dependências externas:
funciona apenas com a entrada e a saída padrão da consola.
"""
from __future__ import annotations

import math
from typing import Callable, Dict, NamedTuple

OPCAO_SAIR = "5"

TITULO = "Calculadora de consola"
MENSAGEM_ENTRADA_INVALIDA = (
    "Entrada inválida: '{valor}' não é um número. "
    "Use, por exemplo, 12, 3.5 ou -7."
)
MENSAGEM_OPCAO_INVALIDA = "Opção inválida: '{valor}'. Introduza um número entre 1 e {ultima}."
MENSAGEM_DIVISAO_POR_ZERO = (
    "Erro: não é possível dividir por zero. Escolha outro divisor e tente novamente."
)
MENSAGEM_SAIDA = "A encerrar a calculadora. Até à próxima!"


class ErroDeDivisaoPorZero(ValueError):
    """Erro de domínio: divisão com divisor igual a zero."""


class Operacao(NamedTuple):
    nome: str
    simbolo: str
    calcular: Callable[[float, float], float]


def somar(primeiro: float, segundo: float) -> float:
    """Devolve a soma dos dois operandos."""
    return primeiro + segundo


def subtrair(primeiro: float, segundo: float) -> float:
    """Devolve a diferença entre os dois operandos."""
    return primeiro - segundo


def multiplicar(primeiro: float, segundo: float) -> float:
    """Devolve o produto dos dois operandos."""
    return primeiro * segundo


def dividir(primeiro: float, segundo: float) -> float:
    """Devolve o quociente, rejeitando divisor igual a zero."""
    if segundo == 0:
        raise ErroDeDivisaoPorZero("Não é possível dividir por zero.")
    return primeiro / segundo


OPERACOES: Dict[str, Operacao] = {
    "1": Operacao("Adição", "+", somar),
    "2": Operacao("Subtração", "-", subtrair),
    "3": Operacao("Multiplicação", "x", multiplicar),
    "4": Operacao("Divisão", "/", dividir),
}


def construir_menu() -> str:
    """Constrói o texto do menu apresentado ao utilizador."""
    linhas = ["", "Escolha uma operação:"]
    for chave in sorted(OPERACOES):
        operacao = OPERACOES[chave]
        linhas.append(f"  {chave} - {operacao.nome} ({operacao.simbolo})")
    linhas.append(f"  {OPCAO_SAIR} - Sair")
    return "\n".join(linhas)


def formatar(valor: float) -> str:
    """Formata um número para apresentação, sem casas decimais inúteis."""
    if math.isfinite(valor) and valor.is_integer() and abs(valor) < 1e16:
        return str(int(valor))
    return f"{valor:g}"


def ler_numero(
    rotulo: str,
    entrada: Callable[[str], str] = input,
    saida: Callable[[str], None] = print,
) -> float:
    """Lê um operando numérico, pedindo nova introdução enquanto for inválido."""
    while True:
        bruto = entrada(rotulo).strip()
        try:
            return float(bruto.replace(",", "."))
        except ValueError:
            saida(MENSAGEM_ENTRADA_INVALIDA.format(valor=bruto))


def executar(
    entrada: Callable[[str], str] = input,
    saida: Callable[[str], None] = print,
) -> int:
    """Executa o ciclo do menu até o utilizador escolher sair. Devolve o código de saída."""
    saida(TITULO)
    saida("=" * len(TITULO))

    while True:
        saida(construir_menu())
        try:
            opcao = entrada("Opção: ").strip()

            if opcao == OPCAO_SAIR:
                saida(MENSAGEM_SAIDA)
                return 0

            operacao = OPERACOES.get(opcao)
            if operacao is None:
                saida(MENSAGEM_OPCAO_INVALIDA.format(valor=opcao, ultima=OPCAO_SAIR))
                continue

            primeiro = ler_numero("Primeiro operando: ", entrada, saida)
            segundo = ler_numero("Segundo operando: ", entrada, saida)
        except (EOFError, KeyboardInterrupt):
            saida("")
            saida(MENSAGEM_SAIDA)
            return 0

        try:
            resultado = operacao.calcular(primeiro, segundo)
        except ErroDeDivisaoPorZero:
            saida(MENSAGEM_DIVISAO_POR_ZERO)
            continue

        saida(
            "Resultado: "
            f"{formatar(primeiro)} {operacao.simbolo} {formatar(segundo)} = {formatar(resultado)}"
        )


def main() -> int:
    """Ponto de entrada da aplicação."""
    return executar()


if __name__ == "__main__":
    raise SystemExit(main())
