"""Tests for the operation catalogue and the evaluate use case."""

from __future__ import annotations

import pytest

from calculator.calculator import (
    OPERATIONS,
    OperationSpec,
    available_operations,
    evaluate,
    resolve,
)
from calculator.errors import (
    DivisionByZeroError,
    InvalidOperandError,
    NegativeSquareRootError,
    UnknownOperationError,
)

REQUIRED_OPERATIONS = ("add", "subtract", "multiply", "divide", "square_root")


def test_catalogue_exposes_the_five_required_operations() -> None:
    assert tuple(spec.name for spec in available_operations()) == REQUIRED_OPERATIONS
    assert set(OPERATIONS) == set(REQUIRED_OPERATIONS)


@pytest.mark.parametrize("name", REQUIRED_OPERATIONS)
def test_every_operation_is_well_described(name: str) -> None:
    spec = OPERATIONS[name]
    assert isinstance(spec, OperationSpec)
    assert callable(spec.func)
    assert spec.description
    assert spec.arity in (1, 2)
    assert spec.usage.startswith(spec.name)


def test_square_root_is_the_only_unary_operation() -> None:
    unary = [spec.name for spec in available_operations() if spec.arity == 1]
    assert unary == ["square_root"]


@pytest.mark.parametrize(
    ("alias", "canonical"),
    [
        ("+", "add"),
        ("soma", "add"),
        ("sum", "add"),
        ("-", "subtract"),
        ("sub", "subtract"),
        ("*", "multiply"),
        ("x", "multiply"),
        ("/", "divide"),
        ("div", "divide"),
        ("sqrt", "square_root"),
        ("raiz", "square_root"),
        ("ADD", "add"),
        ("  Divide  ", "divide"),
    ],
)
def test_resolve_accepts_names_and_aliases(alias: str, canonical: str) -> None:
    assert resolve(alias).name == canonical


def test_resolve_rejects_unknown_operation() -> None:
    with pytest.raises(UnknownOperationError) as excinfo:
        resolve("module")
    assert excinfo.value.code == "unknown_operation"
    assert "unknown operation" in excinfo.value.message


def test_evaluate_dispatches_by_name() -> None:
    assert evaluate("add", [2, 3]) == 5
    assert evaluate("subtract", [2, 3]) == -1
    assert evaluate("multiply", [2, 3]) == 6
    assert evaluate("divide", [6, 3]) == 2
    assert evaluate("square_root", [16]) == 4


@pytest.mark.parametrize(
    ("name", "operands"),
    [
        ("add", [1]),
        ("add", [1, 2, 3]),
        ("square_root", []),
        ("square_root", [4, 2]),
    ],
)
def test_evaluate_rejects_wrong_arity(name: str, operands: list[float]) -> None:
    with pytest.raises(InvalidOperandError) as excinfo:
        evaluate(name, operands)
    assert "expects" in excinfo.value.message


def test_evaluate_propagates_domain_errors() -> None:
    with pytest.raises(DivisionByZeroError):
        evaluate("divide", [1, 0])
    with pytest.raises(NegativeSquareRootError):
        evaluate("square_root", [-4])
