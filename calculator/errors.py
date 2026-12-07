"""Erros de domínio da calculadora.

As mensagens são escritas em português e pensadas para serem apresentadas
diretamente ao utilizador (linha de comandos ou interface gráfica), sem
expor detalhes internos de implementação.
"""


class CalculatorError(ValueError):
    """Entrada inválida ou operação impossível na calculadora.

    Herda de :class:`ValueError` para que código que já trate erros de valor
    (por exemplo ``except ValueError``) continue a funcionar.
    """

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message

    def __str__(self) -> str:  # pragma: no cover - trivial
        return self.message
