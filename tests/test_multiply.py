"""Tests for :func:`calculator.operations.multiply`."""

from __future__ import annotations

import pytest

from calculator import InvalidNumberError, multiply


class TestMultiplySuccess:
    """Given two numbers, the function returns their product."""

    @pytest.mark.parametrize(
        ("left", "right", "expected"),
        [
            (6, 7, 42),
            (0, 9, 0),
            (-4, 5, -20),
            (-4, -5, 20),
            (1, 123456789, 123456789),
            (2.5, 4, 10.0),
            (0.1, 0.2, None),  # asserted with approx below
            (-1.5, 2.0, -3.0),
        ],
    )
    def test_integer_and_float_products(self, left, right, expected):
        result = multiply(left, right)

        if expected is None:
            assert result == pytest.approx(0.02)
        else:
            assert result == expected

    def test_integer_operands_keep_exact_integer_precision(self):
        result = multiply(10**18, 10**18)

        assert result == 10**36
        assert isinstance(result, int)

    def test_float_operand_returns_float(self):
        result = multiply(3, 1.5)

        assert result == 4.5
        assert isinstance(result, float)

    @pytest.mark.parametrize(
        ("left", "right", "expected"),
        [
            ("6", "7", 42),
            (" 6 ", " 7 ", 42),
            ("2.5", "4", 10.0),
            ("-3", 4, -12),
        ],
    )
    def test_numeric_strings_are_coerced(self, left, right, expected):
        assert multiply(left, right) == expected

    def test_is_commutative(self):
        assert multiply(3, 4) == multiply(4, 3)


class TestMultiplyInvalidInput:
    """Empty or non numeric input yields a readable error message."""

    @pytest.mark.parametrize(
        ("left", "right"),
        [
            ("", "2"),
            ("2", ""),
            ("   ", "2"),
            ("abc", "2"),
            ("2", "two"),
            ("2", "3,5"),
            (None, 2),
            (2, None),
            (True, 2),
            (2, False),
        ],
    )
    def test_invalid_operands_raise_invalid_number_error(self, left, right):
        with pytest.raises(InvalidNumberError) as excinfo:
            multiply(left, right)

        assert "number" in str(excinfo.value).lower()

    def test_error_message_identifies_the_invalid_field(self):
        with pytest.raises(InvalidNumberError) as excinfo:
            multiply(2, "abc")

        assert excinfo.value.field == "right operand"
        assert "abc" in str(excinfo.value)

    @pytest.mark.parametrize("value", ["inf", "-inf", "nan", float("inf"), float("nan")])
    def test_non_finite_values_are_rejected(self, value):
        with pytest.raises(InvalidNumberError):
            multiply(value, 2)

    def test_error_is_a_value_error(self):
        """Callers can catch a standard ``ValueError``."""
        with pytest.raises(ValueError):
            multiply("", "")
