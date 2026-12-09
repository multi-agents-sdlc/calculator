"""Testes da validação de operandos e da seleção de operação."""

import unittest

from calculator.errors import InvalidOperandError, InvalidOperationError
from calculator.operations import Operation
from calculator.validation import is_exit, parse_operand, validate_operation


class ParseOperandTest(unittest.TestCase):
    """Critérios: operando numérico é aceite, não numérico é rejeitado."""

    def test_accepts_integer(self):
        self.assertEqual(parse_operand("12"), 12.0)

    def test_accepts_decimal_with_dot(self):
        self.assertEqual(parse_operand("3.5"), 3.5)

    def test_accepts_decimal_with_comma(self):
        self.assertEqual(parse_operand("3,5"), 3.5)

    def test_accepts_negative_values(self):
        self.assertEqual(parse_operand("-7"), -7.0)
        self.assertEqual(parse_operand("-2,25"), -2.25)

    def test_ignores_surrounding_and_inner_spaces(self):
        self.assertEqual(parse_operand("  1 000 "), 1000.0)

    def test_accepts_scientific_notation(self):
        self.assertEqual(parse_operand("1e3"), 1000.0)

    def test_rejects_empty_operand(self):
        with self.assertRaises(InvalidOperandError) as ctx:
            parse_operand("   ")
        self.assertIn("não pode estar vazio", str(ctx.exception))

    def test_rejects_non_numeric_text(self):
        with self.assertRaises(InvalidOperandError) as ctx:
            parse_operand("abc")
        message = str(ctx.exception)
        self.assertIn("não é um número válido", message)
        self.assertIn("abc", message)

    def test_rejects_partial_numeric_text(self):
        with self.assertRaises(InvalidOperandError):
            parse_operand("12abc")

    def test_rejects_non_finite_values(self):
        for raw in ("nan", "inf", "-inf", "Infinity"):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOperandError) as ctx:
                    parse_operand(raw)
                self.assertIn("finito", str(ctx.exception))

    def test_rejects_none(self):
        with self.assertRaises(InvalidOperandError):
            parse_operand(None)

    def test_message_mentions_operand_label(self):
        with self.assertRaises(InvalidOperandError) as ctx:
            parse_operand("abc", label="segundo operando")
        self.assertIn("segundo operando", str(ctx.exception))


class ValidateOperationTest(unittest.TestCase):
    """Critérios: +, -, * e / são válidos; o resto é opção inválida."""

    def test_accepts_supported_symbols(self):
        self.assertIs(validate_operation("+"), Operation.ADDITION)
        self.assertIs(validate_operation("-"), Operation.SUBTRACTION)
        self.assertIs(validate_operation("*"), Operation.MULTIPLICATION)
        self.assertIs(validate_operation("/"), Operation.DIVISION)

    def test_accepts_menu_numbers(self):
        self.assertIs(validate_operation("1"), Operation.ADDITION)
        self.assertIs(validate_operation("2"), Operation.SUBTRACTION)
        self.assertIs(validate_operation("3"), Operation.MULTIPLICATION)
        self.assertIs(validate_operation("4"), Operation.DIVISION)

    def test_accepts_names_without_accents(self):
        self.assertIs(validate_operation("adição"), Operation.ADDITION)
        self.assertIs(validate_operation("SUBTRAÇÃO"), Operation.SUBTRACTION)
        self.assertIs(validate_operation("multiplicacao"), Operation.MULTIPLICATION)
        self.assertIs(validate_operation("Divisão"), Operation.DIVISION)

    def test_accepts_typographic_symbols(self):
        self.assertIs(validate_operation("×"), Operation.MULTIPLICATION)
        self.assertIs(validate_operation("÷"), Operation.DIVISION)
        self.assertIs(validate_operation("−"), Operation.SUBTRACTION)

    def test_rejects_unsupported_operator(self):
        for raw in ("%", "^", "//", "**", "7", "0", "adicaozinha"):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOperationError) as ctx:
                    validate_operation(raw)
                self.assertIn("Opção inválida", str(ctx.exception))

    def test_rejects_empty_choice(self):
        with self.assertRaises(InvalidOperationError) as ctx:
            validate_operation("")
        self.assertIn("Opção inválida", str(ctx.exception))

    def test_error_guides_the_user(self):
        with self.assertRaises(InvalidOperationError) as ctx:
            validate_operation("%")
        message = str(ctx.exception)
        self.assertIn("+", message)
        self.assertIn("sair", message)


class IsExitTest(unittest.TestCase):
    """A opção de saída é reconhecida de forma explícita."""

    def test_accepts_exit_forms(self):
        for raw in ("5", " sair ", "SAIR", "s", "q", "Exit", "saída"):
            with self.subTest(raw=raw):
                self.assertTrue(is_exit(raw))

    def test_does_not_confuse_operations_or_operands_with_exit(self):
        for raw in ("1", "4", "+", "/", "0", "12", ""):
            with self.subTest(raw=raw):
                self.assertFalse(is_exit(raw))


if __name__ == "__main__":
    unittest.main()
