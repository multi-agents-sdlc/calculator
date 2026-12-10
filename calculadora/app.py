"""Ponto de entrada da aplicação de consola."""

from typing import Optional

from calculadora.entrada import EntradaCalculo, Leitor, ler_entrada


def main(ler: Optional[Leitor] = None) -> int:
    """Arranca a aplicação, recolhe os três valores e devolve o código de saída.

    Não há ainda cálculo, validação nem ciclo de repetição: a ``entrada`` é
    apenas recolhida e ficará a cargo da camada de dispatch, numa tarefa
    seguinte.
    """
    entrada: EntradaCalculo = ler_entrada(ler)

    # O cálculo será delegado a `despachar(entrada)` na tarefa seguinte.
    del entrada

    return 0
