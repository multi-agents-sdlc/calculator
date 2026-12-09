"""Calculadora aritmética de consola.

Aplicação de linha de comandos que expõe um menu com as quatro operações
básicas (adição, subtração, multiplicação e divisão) e uma opção de saída.

Não usa base de dados, rede ou autenticação: toda a interação acontece em
stdin/stdout. As funções de leitura/escrita são injetáveis para permitir
testar o fluxo interativo sem depender do terminal.
"""

from __future__ import annotations

from typing import Callable, Dict

Leitor = Callable[[str], str]
Escritor = Callable[[str], None]

OPCAO_SAIR = "0"

# Rótulos do menu, pela ordem em que são apresentados ao utilizador.
MENU: Dict[str, str] = {
    "1": "Adição",
    "2": "Subtração",
    "3": "Multiplicação",
    "4": "Divisão",
    OPCAO_SAIR: "Sair",
}

SIMBOLOS: Dict[str, str] = {"1": "+", "2": "-", "3": "*", "4": "/"}

MENSAGEM_ENTRADA_INVALIDA = (
    "Entrada inválida: introduza um número, por exemplo 12, -3 ou 3.5."
)
MENSAGEM_DIVISAO_POR_ZERO = (
    "Erro: não é possível dividir por zero. Introduza um divisor diferente de zero."
)
MENSAGEM_OPCAO_INVALIDA = "Opção inválida. Escolha 1, 2, 3, 4 ou 0 para sair."


def somar(primeiro: float, segundo: float) -> float:
    """Devolve a soma de dois números."""
    return primeiro + segundo


def subtrair(primeiro: float, segundo: float) -> float:
    """Devolve a diferença entre dois números."""
    return primeiro - segundo


def multiplicar(primeiro: float, segundo: float) -> float:
    """Devolve o produto de dois números."""
    return primeiro * segundo


def dividir(primeiro: float, segundo: float) -> float:
    """Devolve o quociente de dois números.

    Levanta ``ZeroDivisionError`` quando o divisor é zero, para que o fluxo
    interativo possa avisar o utilizador sem terminar a aplicação.
    """
    if segundo == 0:
        raise ZeroDivisionError("divisão por zero")
    return primeiro / segundo


OPERACOES: Dict[str, Callable[[float, float], float]] = {
    "1": somar,
    "2": subtrair,
    "3": multiplicar,
    "4": dividir,
}


def texto_menu() -> str:
    """Devolve o menu da calculadora já formatado."""
    linhas = ["", "=== Calculadora ==="]
    linhas.extend(f"{opcao} - {rotulo}" for opcao, rotulo in MENU.items())
    return "\n".join(linhas)


def formatar_numero(valor: float) -> str:
    """Formata um número para apresentação na consola, sem zeros inúteis."""
    if valor.is_integer():
        return str(int(valor))
    return f"{valor:.10g}"


def ler_numero(rotulo: str, ler: Leitor, escrever: Escritor) -> float:
    """Lê um número, pedindo nova introdução enquanto a entrada for inválida."""
    while True:
        entrada = ler(rotulo)
        try:
            return float(entrada.strip().replace(",", "."))
        except (AttributeError, ValueError):
            escrever(MENSAGEM_ENTRADA_INVALIDA)


def executar_calculadora(ler: Leitor = input, escrever: Escritor = print) -> None:
    """Executa o ciclo do menu até o utilizador escolher a opção de saída."""
    escrever("Bem-vindo à calculadora de consola!")

    while True:
        escrever(texto_menu())
        opcao = ler("Opção: ").strip()

        if opcao == OPCAO_SAIR:
            escrever("A sair da calculadora. Até breve!")
            return

        operacao = OPERACOES.get(opcao)
        if operacao is None:
            escrever(MENSAGEM_OPCAO_INVALIDA)
            continue

        primeiro = ler_numero("Primeiro número: ", ler, escrever)
        segundo = ler_numero("Segundo número: ", ler, escrever)

        try:
            resultado = operacao(primeiro, segundo)
        except ZeroDivisionError:
            escrever(MENSAGEM_DIVISAO_POR_ZERO)
            continue

        escrever(
            "Resultado: "
            f"{formatar_numero(primeiro)} {SIMBOLOS[opcao]} "
            f"{formatar_numero(segundo)} = {formatar_numero(resultado)}"
        )


def main() -> int:
    """Ponto de entrada da aplicação de consola."""
    try:
        executar_calculadora()
    except (EOFError, KeyboardInterrupt):
        print("\nEntrada interrompida. A terminar a calculadora.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
