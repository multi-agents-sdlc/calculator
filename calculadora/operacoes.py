"""Operações aritméticas de domínio da calculadora.

As funções deste módulo são puras: recebem operandos e devolvem o resultado,
sem ler input, escrever output ou manter estado entre chamadas.
"""

from calculadora.erros import ErroDivisaoPorZero


def dividir(a: float, b: float) -> float:
    """Divide ``a`` por ``b`` e devolve o quociente como ``float``.

    Levanta ``ErroDivisaoPorZero`` quando o divisor é zero, garantindo que a
    exceção nativa ``ZeroDivisionError`` nunca propaga para além desta camada.
    """
    if b == 0:
        raise ErroDivisaoPorZero()

    try:
        return float(a / b)
    except ZeroDivisionError as exc:  # pragma: no cover - salvaguarda defensiva
        raise ErroDivisaoPorZero() from exc


__all__ = ["dividir"]
