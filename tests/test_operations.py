"""Unit tests for the pure arithmetic domain."""

from __future__ import annotations

import math

import pytest

from calculator.errors import (
    DivisionByZeroError,
    InvalidOperandError,
    NegativeSquareRootError,
    ResultNotFiniteError,
)
from calculator.operations import add, divide, multiply, square_root, subtract


class TestAdd:
    def test_adds_integers(self) -> None:
        assert add(2, 3) == 5

    def test_adds_floats(self) -> None:
        assert add(1.5, 2.25) == 3.75

    def test_adds_negatives_and_zero(self) -> None:
        assert add(-7, 7) == 0
        assert add(-2.5, 1) == -1.5


class TestSubtract:
    def test_subtracts(self) -> None:
        assert subtract(10, 4) == 6

    def test_can_go_negative(self) -> None:
        assert subtract(4, 10) == -6

    def test_subtracts_floats(self) -> None:
        assert subtract(0.5, 0.25) == 0.25


class TestMultiply:
    def test_multiplies(self) -> None:
        assert multiply(6, 7) == 42

    def test_multiplies_by_zero(self) -> None:
        assert multiply(1234, 0) == 0

    def test_multiplies_negatives(self) -> None:
        assert multiply(-3, -4) == 12
        assert multiply(-3, 4) == -12


class TestDivide:
    def test_divides(self) -> None:
        assert divide(6, 3) == 2
        assert divide(7, 2) == 3.5

    def test_result_is_float_even_for_exact_division(self) -> None:
        assert divide(9, 3) == 3.0

    def test_repeating_decimal_is_approximate(self) -> None:
        assert divide(1, 3) == pytest.approx(0.3333333333333333)

    def test_zero_numerator(self) -> None:
        assert divide(0, 5) == 0

    @pytest.mark.parametrize("divisor", [0, 0.0, -0.0])
    def test_rejects_zero_divisor(self, divisor: float) -> None:
        with pytest.raises(DivisionByZeroError) as excinfo:
            divide(1, divisor)
        assert excinfo.value.code == "division_by_zero"

    def test_rejects_nan_divisor(self) -> None:
        with pytest.raises(InvalidOperandError):
            divide(1, math.nan)


class TestSquareRoot:
    @pytest.mark.parametrize(
        ("radicand", "expected"),
        [(0, 0.0), (1, 1.0), (4, 2.0), (9, 3.0), (2.25, 1.5), (1e6, 1000.0)],
    )
    def test_perfect_and_simple_roots(self, radicand: float, expected: float) -> None:
        assert square_root(radicand) == pytest.approx(expected)

    def test_irrational_root_is_approximate(self) -> None:
        assert square_root(2) == pytest.approx(math.sqrt(2))

    def test_rejects_negative_radicand(self) -> None:
        with pytest.raises(NegativeSquareRootError) as excinfo:
            square_root(-1)
        assert excinfo.value.code == "negative_square_root"

    def test_negative_zero_is_allowed(self) -> None:
        assert square_root(-0.0) == 0.0


class TestOperandValidation:
    @pytest.mark.parametrize("bad", ["2", None, [1], True, False])
    def test_rejects_non_numeric_operands(self, bad: object) -> None:
        with pytest.raises(InvalidOperandError):
            add(bad, 1)  # type: ignore[arg-type]

    @pytest.mark.parametrize("bad", [math.nan, math.inf, -math.inf])
    def test_rejects_non_finite_operands(self, bad: float) -> None:
        with pytest.raises(InvalidOperandError):
            subtract(bad, 1)

    def test_rejects_overflowing_result(self) -> None:
        with pytest.raises(ResultNotFiniteError) as excinfo:
            multiply(1e308, 10)
        assert excinfo.value.code == "result_not_finite"
