"""Calculadora aritmética de consola.

Estrutura base do pacote: leitura da entrada do utilizador e ponto de entrada
executável via ``python -m calculadora``.

Importar este pacote não executa a aplicação.
"""

from calculadora.app import main
from calculadora.entrada import EntradaCalculo, ler_entrada

__all__ = ["EntradaCalculo", "ler_entrada", "main"]
