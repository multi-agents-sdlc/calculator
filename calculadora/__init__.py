"""Calculadora de consola.

O pacote está dividido em camadas com responsabilidades distintas:

* :mod:`calculadora.operacoes` — núcleo aritmético puro. Não faz I/O e não
  valida entradas; devolve apenas resultados.
* Camada de consola (a implementar em tarefas próprias) — leitura de
  ``stdin``, validação de operandos/operadores e apresentação de mensagens
  de erro ao utilizador.

Manter o núcleo puro permite testá-lo isoladamente e reutilizá-lo em
qualquer outra camada (CLI, web, testes) sem efeitos colaterais.
"""

from . import operacoes

__all__ = ["operacoes"]
