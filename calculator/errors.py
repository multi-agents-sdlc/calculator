"""Erros previsíveis da calculadora de consola.

Todos os erros de domínio expõem uma mensagem em português, pronta a mostrar
ao utilizador, que explica o problema e como corrigir a entrada. O objetivo é
que nenhum erro previsível provoque o encerramento abrupto da aplicação.
"""

from typing import Optional


class CalculatorError(Exception):
    """Base de todos os erros esperados (recuperáveis pelo utilizador)."""

    default_message = "Ocorreu um erro inesperado. Tente novamente."

    def __init__(self, message: Optional[str] = None) -> None:
        self.message = message or self.default_message
        super().__init__(self.message)

    def __str__(self) -> str:
        return self.message


class InvalidOperandError(CalculatorError):
    """O texto introduzido não representa um número utilizável."""

    default_message = (
        "Valor inválido: introduza um número, por exemplo 7, -3 ou 2.5."
    )

    def __init__(
        self,
        raw_value: Optional[str] = None,
        message: Optional[str] = None,
    ) -> None:
        self.raw_value = raw_value
        if message is None and raw_value is not None:
            text = raw_value.strip()
            if text:
                message = (
                    'Valor inválido: "{value}". Introduza um número, '
                    "por exemplo 7, -3 ou 2.5."
                ).format(value=text)
        super().__init__(message)

    @classmethod
    def empty(cls) -> "InvalidOperandError":
        """Erro específico para entrada vazia."""
        return cls(
            message=(
                "Nenhum valor introduzido: escreva um número, "
                "por exemplo 7, -3 ou 2.5."
            )
        )

    @classmethod
    def not_finite(cls, raw_value: str) -> "InvalidOperandError":
        """Erro para valores não finitos (inf, nan, overflow)."""
        return cls(
            message=(
                'Valor inválido: "{value}" não é um número finito. '
                "Introduza um número, por exemplo 7, -3 ou 2.5."
            ).format(value=raw_value.strip())
        )


class DivisionByZeroError(CalculatorError):
    """Tentativa de divisão por zero."""

    default_message = (
        "Não é possível dividir por zero: introduza um divisor "
        "diferente de zero."
    )


class InvalidOptionError(CalculatorError):
    """Opção de menu inexistente."""

    default_message = "Opção inválida. Escolha uma opção de 1 a 5."

    def __init__(
        self,
        raw_value: Optional[str] = None,
        message: Optional[str] = None,
    ) -> None:
        self.raw_value = raw_value
        if message is None and raw_value is not None:
            text = raw_value.strip()
            if text:
                message = (
                    'Opção inválida: "{value}". Escolha uma opção de 1 a 5.'
                ).format(value=text)
        super().__init__(message)
