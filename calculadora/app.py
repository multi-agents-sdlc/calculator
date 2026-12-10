"""Ponto de entrada da aplicação de consola."""

from __future__ import annotations

from calculadora.entrada import EntradaCalculo, ler_entrada


def main() -> int:
    """Arranca a aplicação, lê os três valores e termina com código 0.

    A ``EntradaCalculo`` obtida é consumida pela camada de dispatch numa tarefa
    seguinte; aqui garante-se apenas a leitura sequencial e a terminação limpa.
    """
    entrada: EntradaCalculo = ler_entrada()
    # Sem cálculo nesta tarefa: a entrada fica pronta para o dispatch.
    _ = entrada
    return 0
