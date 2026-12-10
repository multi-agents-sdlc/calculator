"""Verifica que o contrato da interface de consola está documentado e é coerente.

Este teste protege a documentação (`docs/contrato-interface-console.md`) contra
derivas: garante que o menu, os prompts, a regra de formatação do resultado e as
mensagens de erro padronizadas continuam definidos e que a gramática de entrada
documentada aceita/rejeita exatamente os exemplos documentados.

Não implementa nem valida aritmética.
"""

from __future__ import annotations

import re
import unittest
from pathlib import Path

CONTRACT_PATH = Path(__file__).resolve().parents[1] / "docs" / "contrato-interface-console.md"

MENU_OPTIONS = (
    "1 - Adição",
    "2 - Subtração",
    "3 - Multiplicação",
    "4 - Divisão",
    "0 - Sair",
)

PROMPTS = (
    "Escolha uma opção:",
    "Introduza o primeiro operando:",
    "Introduza o segundo operando:",
)

RESULT_PREFIX = "Resultado:"
EXIT_MESSAGE = "A sair."

CONTRACT_ERROR_MESSAGES = (
    "Erro: opção inválida. Escolha 0, 1, 2, 3 ou 4.",
    "Erro: entrada inválida. Introduza um número (ex.: 12, 3.5, -0.25).",
    "Erro: divisão por zero não é permitida.",
)

OPERAND_PATTERN = r"^[+-]?(\d+(\.\d+)?|\.\d+)$"

ACCEPTED_OPERANDS = ("12", "-3", "+7", "0", "3.5", "-0.25", ".5")

REJECTED_OPERANDS = ("", "abc", "1,5", "1e3", "12.", "--3", "1 000", "NaN", "inf", "R$ 5")


class ConsoleInterfaceContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.contract = CONTRACT_PATH.read_text(encoding="utf-8")

    def test_contract_document_exists(self) -> None:
        self.assertTrue(
            CONTRACT_PATH.is_file(),
            f"Contrato da interface não encontrado em {CONTRACT_PATH}",
        )

    def test_menu_defines_four_operations_and_exit(self) -> None:
        for option in MENU_OPTIONS:
            with self.subTest(option=option):
                self.assertIn(option, self.contract)

    def test_prompt_order_is_first_then_second_operand(self) -> None:
        for prompt in PROMPTS:
            with self.subTest(prompt=prompt):
                self.assertIn(prompt, self.contract)

        first = self.contract.index("Introduza o primeiro operando:")
        second = self.contract.index("Introduza o segundo operando:")
        self.assertLess(first, second, "A ordem dos operandos deve ser primeiro e depois segundo")

    def test_result_output_rule_is_defined(self) -> None:
        self.assertIn(RESULT_PREFIX, self.contract)
        self.assertIn('f"{valor:.10f}"', self.contract)
        self.assertIn('texto.rstrip("0").rstrip(".")', self.contract)

    def test_standard_error_messages_are_defined(self) -> None:
        for message in CONTRACT_ERROR_MESSAGES:
            with self.subTest(message=message):
                self.assertIn(message, self.contract)
                self.assertTrue(message.startswith("Erro: "))

    def test_error_messages_share_single_prefix_convention(self) -> None:
        prefixed = re.findall(r"Erro: [^\n|`]+", self.contract)
        self.assertTrue(prefixed, "O contrato deve conter mensagens de erro com prefixo 'Erro: '")

    def test_input_grammar_is_documented(self) -> None:
        self.assertIn(OPERAND_PATTERN, self.contract)

    def test_documented_grammar_accepts_documented_examples(self) -> None:
        for value in ACCEPTED_OPERANDS:
            with self.subTest(value=value):
                self.assertIsNotNone(
                    re.fullmatch(OPERAND_PATTERN, value.strip()),
                    f"O contrato apresenta {value!r} como aceite, mas a gramática rejeita",
                )

    def test_documented_grammar_rejects_documented_examples(self) -> None:
        for value in REJECTED_OPERANDS:
            with self.subTest(value=value):
                self.assertIsNone(
                    re.fullmatch(OPERAND_PATTERN, value.strip()),
                    f"O contrato apresenta {value!r} como rejeitado, mas a gramática aceita",
                )

    def test_clean_exit_is_documented(self) -> None:
        self.assertIn(EXIT_MESSAGE, self.contract)
        self.assertIn("código de saída `0`", self.contract)


if __name__ == "__main__":
    unittest.main()
