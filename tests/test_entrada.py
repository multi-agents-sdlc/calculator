import unittest
from unittest import mock

from calculadora.entrada import (
    PROMPT_OPERADOR,
    PROMPT_PRIMEIRO_OPERANDO,
    PROMPT_SEGUNDO_OPERANDO,
    EntradaCalculo,
    ler_entrada,
)


class LerEntradaTests(unittest.TestCase):
    def test_le_os_tres_valores_pela_ordem_pedida(self):
        respostas = iter(["12", "+", "30"])
        prompts = []

        def leitor_falso(prompt):
            prompts.append(prompt)
            return next(respostas)

        entrada = ler_entrada(leitor_falso)

        self.assertEqual(
            prompts,
            [PROMPT_PRIMEIRO_OPERANDO, PROMPT_OPERADOR, PROMPT_SEGUNDO_OPERANDO],
        )
        self.assertEqual(
            entrada,
            EntradaCalculo(
                operando_esquerdo="12", operador="+", operando_direito="30"
            ),
        )

    def test_prompts_identificam_os_operadores_validos(self):
        for operador in ("+", "-", "*", "/"):
            self.assertIn(operador, PROMPT_OPERADOR)

    def test_guarda_os_valores_em_texto_sem_validar(self):
        # A validação numérica é delegada às tarefas seguintes: a leitura
        # devolve o que o utilizador escreveu, tal e qual.
        respostas = iter(["abc", "%", ""])
        entrada = ler_entrada(lambda _prompt: next(respostas))

        self.assertEqual(
            entrada,
            EntradaCalculo(
                operando_esquerdo="abc", operador="%", operando_direito=""
            ),
        )

    def test_usa_input_por_omissao(self):
        with mock.patch(
            "builtins.input", side_effect=["1,5", "*", "2"]
        ) as input_falso:
            entrada = ler_entrada()

        self.assertEqual(input_falso.call_count, 3)
        self.assertEqual(
            entrada,
            EntradaCalculo(
                operando_esquerdo="1,5", operador="*", operando_direito="2"
            ),
        )


if __name__ == "__main__":
    unittest.main()
