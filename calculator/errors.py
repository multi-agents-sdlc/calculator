"""Erros de domínio da calculadora.

Todos os erros de negócio derivam de :class:`CalculationError`, pelo que as
camadas superiores (CLI, API, UI) podem tratar qualquer falha previsível
capturando apenas esta exceção e apresentando a mensagem ao utilizador.
"""


class CalculationError(ValueError):
    """Erro de domínio previsível (entrada inválida ou operação impossível)."""


class InvalidNumberError(CalculationError):
    """A entrada não representa um número válido."""


class DivisionByZeroError(CalculationError):
    """O divisor é zero, pelo que o quociente não está definido."""


class UnsupportedOperationError(CalculationError):
    """A operação pedida não está implementada."""
