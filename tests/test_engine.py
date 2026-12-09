"""Testes da camada de cálculo (motor puro, sem I/O)."""

from __future__ import annotations

from decimal import Decimal
import unittest

from calculator.engine import (
    CalculationError,
    DivisionByZeroError,
    InvalidOperandError,
    Operation,
    UnknownOperationError,
    add,
    calculate,
    divide,
    format_result,
    multiply,
    parse_operand,
    subtract,
)


class AdditionTests(unittest.TestCase):
    def test_adds_integers(self) -> None:
        self.assertEqual(add(2, 3), Decimal("5"))

    def test_adds_decimals_without_float_artifacts(self) -> None:
        self.assertEqual(add(0.1, 0.2), Decimal("0.3"))

    def test_adds_negative_numbers(self) -> None:
        self.assertEqual(add(-7, 4), Decimal("-3"))

    def test_adds_accepts_numeric_text(self) -> None:
        self.assertEqual(add("10", "5"), Decimal("15"))


class SubtractionTests(unittest.TestCase):
    def test_subtracts_integers(self) -> None:
        self.assertEqual(subtract(10, 4), Decimal("6"))

    def test_subtracts_producing_negative_result(self) -> None:
        self.assertEqual(subtract(3, 8.5), Decimal("-5.5"))

    def test_subtracts_accepts_decimal_instances(self) -> None:
        self.assertEqual(subtract(Decimal("1.75"), Decimal("0.25")), Decimal("1.5"))


class MultiplicationTests(unittest.TestCase):
    def test_multiplies_integers(self) -> None:
        self.assertEqual(multiply(6, 7), Decimal("42"))

    def test_multiplies_by_zero(self) -> None:
        self.assertEqual(multiply(1234, 0), Decimal("0"))

    def test_multiplies_negative_numbers(self) -> None:
        self.assertEqual(multiply(-2.5, 4), Decimal("-10"))


class DivisionTests(unittest.TestCase):
    def test_divides_exactly(self) -> None:
        self.assertEqual(divide(10, 4), Decimal("2.5"))

    def test_divides_integers(self) -> None:
        self.assertEqual(divide(9, 3), Decimal("3"))

    def test_divides_negative_dividend(self) -> None:
        self.assertEqual(divide(-8, 2), Decimal("-4"))

    def test_division_by_zero_is_rejected(self) -> None:
        with self.assertRaises(DivisionByZeroError) as ctx:
            divide(10, 0)
        self.assertIsInstance(ctx.exception, CalculationError)
        self.assertIn("zero", str(ctx.exception))

    def test_division_by_zero_through_dispatcher_is_rejected(self) -> None:
        with self.assertRaises(DivisionByZeroError):
            calculate(Operation.DIVIDE, 1, 0)

    def test_division_by_zero_does_not_leak_invalid_result(self) -> None:
        result = None
        try:
            result = divide(5, 0)
        except DivisionByZeroError:
            pass
        self.assertIsNone(result)


class CalculateDispatcherTests(unittest.TestCase):
    def test_dispatches_each_operation(self) -> None:
        self.assertEqual(calculate(Operation.ADD, 2, 3), Decimal("5"))
        self.assertEqual(calculate(Operation.SUBTRACT, 2, 3), Decimal("-1"))
        self.assertEqual(calculate(Operation.MULTIPLY, 2, 3), Decimal("6"))
        self.assertEqual(calculate(Operation.DIVIDE, 6, 3), Decimal("2"))

    def test_accepts_string_operation_names(self) -> None:
        self.assertEqual(calculate("add", 1, 1), Decimal("2"))

    def test_rejects_unknown_operation(self) -> None:
        with self.assertRaises(UnknownOperationError):
            calculate("power", 2, 3)


class ParseOperandTests(unittest.TestCase):
    def test_parses_plain_integer(self) -> None:
        self.assertEqual(parse_operand("12"), Decimal("12"))

    def test_trims_surrounding_whitespace(self) -> None:
        self.assertEqual(parse_operand("  -3.5  "), Decimal("-3.5"))

    def test_accepts_comma_as_decimal_separator(self) -> None:
        self.assertEqual(parse_operand("3,5"), Decimal("3.5"))

    def test_rejects_non_numeric_text(self) -> None:
        with self.assertRaises(InvalidOperandError):
            parse_operand("abc")

    def test_rejects_empty_text(self) -> None:
        with self.assertRaises(InvalidOperandError):
            parse_operand("   ")

    def test_rejects_non_finite_values(self) -> None:
        for raw in ("nan", "NaN", "Infinity", "-inf"):
            with self.subTest(raw=raw):
                with self.assertRaises(InvalidOperandError):
                    parse_operand(raw)

    def test_rejects_boolean_operands(self) -> None:
        with self.assertRaises(InvalidOperandError):
            add(True, 1)


class FormatResultTests(unittest.TestCase):
    def test_formats_integers_without_decimal_part(self) -> None:
        self.assertEqual(format_result(Decimal("42.000")), "42")

    def test_formats_decimal_results(self) -> None:
        self.assertEqual(format_result(Decimal("2.5")), "2.5")

    def test_formats_zero(self) -> None:
        self.assertEqual(format_result(Decimal("0.000")), "0")

    def test_limits_decimal_places(self) -> None:
        self.assertEqual(format_result(divide(1, 3)), "0.3333333333")

    def test_uses_plain_notation_for_large_numbers(self) -> None:
        self.assertEqual(format_result(Decimal("1E+6")), "1000000")


if __name__ == "__main__":  # pragma: no cover
    unittest.main()
