import unittest
from unittest import mock

from calculadora.app import main


class MainTests(unittest.TestCase):
    def test_le_tres_valores_e_termina_com_codigo_zero(self):
        with mock.patch(
            "builtins.input", side_effect=["7", "-", "2"]
        ) as input_falso:
            codigo_saida = main()

        self.assertEqual(codigo_saida, 0)
        self.assertEqual(input_falso.call_count, 3)

    def test_pede_primeiro_operando_antes_de_ler(self):
        prompts = []

        def leitor_falso(prompt):
            prompts.append(prompt)
            return "0"

        with mock.patch("builtins.input", leitor_falso):
            main()

        self.assertTrue(prompts)
        self.assertIn("operando", prompts[0].lower())


if __name__ == "__main__":
    unittest.main()
