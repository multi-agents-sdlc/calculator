"""Exceções de domínio da calculadora.

Estas exceções isolam as regras de negócio dos detalhes de apresentação: a
camada de consola é responsável por convertê-las em mensagens para o
utilizador. Nenhuma exceção nativa do Python deve escapar do domínio.
"""


class ErroDivisaoPorZero(Exception):
    """Levantada quando se tenta dividir por zero.

    Substitui a exceção nativa ``ZeroDivisionError`` para que a camada de
    domínio não exponha detalhes da implementação e para que a consola possa
    distinguir este caso de erro de qualquer outra falha inesperada.
    """

    MENSAGEM = "Erro: divisão por zero"

    def __init__(self, mensagem: str | None = None) -> None:
        super().__init__(mensagem or self.MENSAGEM)


__all__ = ["ErroDivisaoPorZero"]
