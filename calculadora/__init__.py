"""Calculadora de consola.

Estrutura base do pacote: a leitura da entrada do utilizador vive em
:mod:`calculadora.entrada` e o ponto de entrada em :func:`calculadora.app.main`.
O cálculo aritmético e a validação são adicionados por tarefas seguintes.
"""

from calculadora.app import main
from calculadora.entrada import EntradaCalculo, ler_entrada

__all__ = ["EntradaCalculo", "ler_entrada", "main"]
