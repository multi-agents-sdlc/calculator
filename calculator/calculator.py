"""Application layer: the operation catalogue and the calculate use case.

The catalogue is the single source of truth for what the calculator can do. The
CLI, the help text and the tests all read from it, so adding an operation means
adding one entry here.
"""

from __future__ import annotations

from dataclasses import dataclass
from types import MappingProxyType
from typing import Callable, Mapping, Sequence, Tuple

from calculator import operations
from calculator.errors import InvalidOperandError, UnknownOperationError

Number = int | float
Operation = Callable[..., Number]


@dataclass(frozen=True)
class OperationSpec:
    """Describes one supported operation."""

    name: str
    symbol: str
    arity: int
    func: Operation
    description: str

    @property
    def usage(self) -> str:
        if self.arity == 1:
            return f"{self.name} <x>"
        return f"{self.name} <a> <b>"


SPECS: Tuple[OperationSpec, ...] = (
    OperationSpec("add", "+", 2, operations.add, "soma dois números"),
    OperationSpec("subtract", "-", 2, operations.subtract, "subtrai o segundo ao primeiro"),
    OperationSpec("multiply", "*", 2, operations.multiply, "multiplica dois números"),
    OperationSpec("divide", "/", 2, operations.divide, "divide o primeiro pelo segundo"),
    OperationSpec(
        "square_root", "sqrt", 1, operations.square_root, "raiz quadrada de um número"
    ),
)

OPERATIONS: Mapping[str, OperationSpec] = MappingProxyType(
    {spec.name: spec for spec in SPECS}
)

ALIASES: Mapping[str, str] = MappingProxyType(
    {
        "+": "add",
        "soma": "add",
        "somar": "add",
        "sum": "add",
        "-": "subtract",
        "sub": "subtract",
        "subtracao": "subtract",
        "subtrair": "subtract",
        "*": "multiply",
        "x": "multiply",
        "mul": "multiply",
        "multiplicacao": "multiply",
        "multiplicar": "multiply",
        "/": "divide",
        "div": "divide",
        "divisao": "divide",
        "dividir": "divide",
        "sqrt": "square_root",
        "raiz": "square_root",
        "raiz_quadrada": "square_root",
    }
)


def resolve(name: str) -> OperationSpec:
    """Return the spec for ``name`` or an alias of it."""
    key = name.strip().lower()
    canonical = key if key in OPERATIONS else ALIASES.get(key)
    if canonical is None or canonical not in OPERATIONS:
        available = ", ".join(spec.name for spec in SPECS)
        raise UnknownOperationError(
            f"unknown operation {name!r}; available operations: {available}"
        )
    return OPERATIONS[canonical]


def available_operations() -> Tuple[OperationSpec, ...]:
    """Return every supported operation in catalogue order."""
    return SPECS


def evaluate(name: str, operands: Sequence[object]) -> Number:
    """Apply the operation called ``name`` to ``operands``.

    Validates the arity before delegating to the domain function so the caller
    gets a precise message instead of a ``TypeError`` from the call site.
    """
    spec = resolve(name)
    if len(operands) != spec.arity:
        raise InvalidOperandError(
            f"operation {spec.name!r} expects {spec.arity} "
            f"operand(s), got {len(operands)}"
        )
    return spec.func(*operands)
