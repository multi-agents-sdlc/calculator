"""Testes da operação de adição."""

from __future__ import annotations

import pytest

from calculator import InvalidOperandError, add, to_number


class TestAdditionSuccess:
    def test_adds_two_integers(self) -> None:
        assert add(2, 3) == 5

    def test_adds_two_floats(self) -> None:
        assert add(0.5, 0.25) == 0.75

    def test_adds_integer_and_float(self) -> None:
        assert add(2, 0.5) == 2.5

    def test_adds_negative_numbers(self) -> None:
        assert add(-4, -6) == -10

    def test_adds_negative_and_positive(self) -> None:
        assert add(-7, 7) == 0

    def test_adds_zero(self) -> None:
        assert add(0, 0) == 0

    def test_adds_large_numbers(self) -> None:
        assert add(10**18, 1) == 10**18 + 1

    def test_integer_operands_return_integer_result(self) -> None:
        assert isinstance(add(1, 2), int)

    def test_float_operand_returns_float_result(self) -> None:
        assert isinstance(add(1, 2.0), float)

    def test_adds_numeric_strings(self) -> None:
        assert add("2", "3") == 5
        assert add("2.5", "0,5") == 3.0


class TestAdditionInvalidInput:
    @pytest.mark.parametrize("value", ["", "   ", None])
    def test_rejects_empty_operand(self, value: object) -> None:
        with pytest.raises(InvalidOperandError):
            add(value, 1)
        with pytest.raises(InvalidOperandError):
            add(1, value)

    @pytest.mark.parametrize("value", ["abc", "12abc", "1_000", "--2", "NaN", "inf"])
    def test_rejects_non_numeric_operand(self, value: str) -> None:
        with pytest.raises(InvalidOperandError):
            add(value, 1)

    @pytest.mark.parametrize("value", [True, False, [], {}, object()])
    def test_rejects_non_number_types(self, value: object) -> None:
        with pytest.raises(InvalidOperandError):
            add(value, 1)

    def test_rejects_infinite_float(self) -> None:
        with pytest.raises(InvalidOperandError):
            add(float("inf"), 1)

    def test_error_is_a_value_error(self) -> None:
        with pytest.raises(ValueError):
            add("abc", 1)

    def test_error_message_identifies_the_field(self) -> None:
        with pytest.raises(InvalidOperandError) as exc_info:
            add("abc", 1)
        assert "primeiro operando" in str(exc_info.value)

        with pytest.raises(InvalidOperandError) as exc_info:
            add(1, "abc")
        assert "segundo operando" in str(exc_info.value)


class TestToNumber:
    def test_keeps_integers(self) -> None:
        assert to_number("42") == 42
        assert isinstance(to_number("42"), int)

    def test_keeps_floats(self) -> None:
        assert to_number("4.2") == pytest.approx(4.2)
        assert isinstance(to_number("4.2"), float)

    def test_accepts_decimal_comma(self) -> None:
        assert to_number("4,2") == pytest.approx(4.2)

    def test_accepts_scientific_notation(self) -> None:
        assert to_number("2e3") == pytest.approx(2000.0)

    def test_strips_surrounding_whitespace(self) -> None:
        assert to_number("  7  ") == 7
