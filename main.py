"""Ponto de entrada da calculadora de consola.

Uso:
    python main.py
"""

from __future__ import annotations

from calculator.cli import CalculatorApp


def main() -> int:
    """Arranca a aplicação e devolve o código de saída do processo."""
    return CalculatorApp().run()


if __name__ == "__main__":
    raise SystemExit(main())
