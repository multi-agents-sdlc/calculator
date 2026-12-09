"""Calculadora de consola.

Pacote organizado por responsabilidades:

* :mod:`calculator.validation` - leitura e validação das entradas do utilizador.
* :mod:`calculator.operations` - regras aritméticas e formatação de resultados.
* :mod:`calculator.cli` - interface de consola (menu, prompts e mensagens).
* :mod:`calculator.errors` - erros de domínio com mensagens para o utilizador.

A aplicação usa apenas a entrada e saída padrão, sem base de dados,
rede ou autenticação.
"""

from calculator.validation import Operation, parse_operand, parse_operation

__all__ = ["Operation", "parse_operand", "parse_operation"]
