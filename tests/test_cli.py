"""Testes do arranque da aplicação de consola e do prompt inicial."""

from __future__ import annotations

import io
import subprocess
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

from calculadora import cli

RAIZ_PROJETO = Path(__file__).resolve().parents[1]


class TestCliMain(unittest.TestCase):
    """Comportamento de ``cli.main`` (sem loop interativo nesta fase)."""

    def test_main_imprime_prompt_inicial_e_devolve_zero(self) -> None:
        stdout = io.StringIO()
        stderr = io.StringIO()

        with redirect_stdout(stdout), redirect_stderr(stderr):
            codigo = cli.main([])

        self.assertEqual(codigo, 0)
        self.assertEqual(stderr.getvalue(), "")

        saida = stdout.getvalue()
        self.assertTrue(saida.strip(), "o arranque deve imprimir o prompt inicial")
        for simbolo in ("+", "-", "*", "/"):
            self.assertIn(simbolo, saida)

    def test_main_aceita_argv_por_omissao(self) -> None:
        stdout = io.StringIO()

        with redirect_stdout(stdout):
            codigo = cli.main()

        self.assertEqual(codigo, 0)
        self.assertTrue(stdout.getvalue().strip())


class TestEntrypoint(unittest.TestCase):
    """``python -m calculadora`` deve arrancar sem erros de import."""

    def test_python_m_calculadora_arranca_sem_erros(self) -> None:
        resultado = subprocess.run(
            [sys.executable, "-m", "calculadora"],
            cwd=RAIZ_PROJETO,
            capture_output=True,
            text=True,
            timeout=60,
        )

        self.assertEqual(resultado.returncode, 0, resultado.stderr)
        self.assertNotIn("Traceback", resultado.stderr)
        self.assertNotIn("ImportError", resultado.stderr)
        self.assertNotIn("ModuleNotFoundError", resultado.stderr)
        self.assertTrue(resultado.stdout.strip(), "o arranque deve imprimir o prompt inicial")


if __name__ == "__main__":
    unittest.main()
