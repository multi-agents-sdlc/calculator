"""Testes de estrutura e arranque da aplicação de consola.

Cobrem os critérios de aceitação desta tarefa: menu apresentado em ambos os
pontos de entrada, saída com código 0, opção inválida sem terminar a sessão e
importação do pacote sem efeitos secundários.
"""

from __future__ import annotations

import subprocess
import sys
import unittest
from pathlib import Path

from calculadora import main as app

PROJECT_ROOT = Path(__file__).resolve().parent.parent

EXPECTED_MENU_LABELS = ("Adição", "Subtração", "Multiplicação", "Divisão", "Sair")


class FakeConsole:
    """Substitui ``input``/``print`` por respostas pré-definidas."""

    def __init__(self, *answers: str) -> None:
        self._answers = list(answers)
        self.output: list[str] = []

    def read(self, prompt: str) -> str:
        self.output.append(prompt)
        if not self._answers:
            raise EOFError
        return self._answers.pop(0)

    def write(self, message: str) -> None:
        self.output.append(message)

    @property
    def text(self) -> str:
        return "\n".join(self.output)


def run_project(*cmd: str, stdin: str = "") -> subprocess.CompletedProcess[str]:
    """Executa um arranque real do projeto a partir da raiz do repositório."""
    return subprocess.run(
        list(cmd),
        cwd=PROJECT_ROOT,
        input=stdin,
        capture_output=True,
        text=True,
        timeout=60,
    )


class MenuTests(unittest.TestCase):
    def test_menu_mostra_quatro_operacoes_e_sair(self) -> None:
        console = FakeConsole(app.EXIT_OPTION)
        exit_code = app.run(read=console.read, write=console.write)

        self.assertEqual(exit_code, app.EXIT_OK)
        for label in EXPECTED_MENU_LABELS:
            self.assertIn(label, console.text)

    def test_sair_devolve_codigo_zero(self) -> None:
        console = FakeConsole(app.EXIT_OPTION)
        exit_code = app.run(read=console.read, write=console.write)

        self.assertEqual(exit_code, 0)

    def test_opcao_invalida_informa_e_volta_ao_menu(self) -> None:
        console = FakeConsole("9", app.EXIT_OPTION)
        exit_code = app.run(read=console.read, write=console.write)

        self.assertEqual(exit_code, 0)
        self.assertIn("Opção inválida", console.text)
        # O menu é repetido antes de cada leitura, logo aparece duas vezes.
        self.assertEqual(console.text.count("=== Calculadora ==="), 2)

    def test_operacao_valida_nao_termina_a_sessao(self) -> None:
        console = FakeConsole("1", app.EXIT_OPTION)
        exit_code = app.run(read=console.read, write=console.write)

        self.assertEqual(exit_code, 0)
        self.assertIn("Adição", console.text)
        self.assertNotIn("Traceback", console.text)

    def test_entrada_terminada_encerra_com_codigo_zero(self) -> None:
        console = FakeConsole()
        exit_code = app.run(read=console.read, write=console.write)

        self.assertEqual(exit_code, 0)


class StructureTests(unittest.TestCase):
    def test_ficheiros_esperados_existem(self) -> None:
        for relative in (
            "calculadora/__init__.py",
            "calculadora/__main__.py",
            "calculadora/main.py",
            "main.py",
            "tests",
            "README.md",
        ):
            self.assertTrue((PROJECT_ROOT / relative).exists(), relative)

    def test_readme_referencia_python_3_10(self) -> None:
        readme = (PROJECT_ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("3.10", readme)

    def test_importacao_do_pacote_sem_efeitos_secundarios(self) -> None:
        result = run_project(sys.executable, "-c", "import calculadora")

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout, "")
        self.assertEqual(result.stderr, "")


class EntryPointTests(unittest.TestCase):
    def test_python_m_calculadora_arranca_e_sai(self) -> None:
        result = run_project(
            sys.executable, "-m", "calculadora", stdin=f"{app.EXIT_OPTION}\n"
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("=== Calculadora ===", result.stdout)
        for label in EXPECTED_MENU_LABELS:
            self.assertIn(label, result.stdout)
        self.assertNotIn("Traceback", result.stderr)

    def test_python_main_py_arranca_e_sai(self) -> None:
        result = run_project(
            sys.executable, "main.py", stdin=f"{app.EXIT_OPTION}\n"
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("=== Calculadora ===", result.stdout)
        for label in EXPECTED_MENU_LABELS:
            self.assertIn(label, result.stdout)
        self.assertNotIn("Traceback", result.stderr)

    def test_ambos_os_pontos_de_entrada_sao_equivalentes(self) -> None:
        stdin = f"7\n{app.EXIT_OPTION}\n"
        via_module = run_project(sys.executable, "-m", "calculadora", stdin=stdin)
        via_script = run_project(sys.executable, "main.py", stdin=stdin)

        self.assertEqual(via_module.returncode, 0, via_module.stderr)
        self.assertEqual(via_module.returncode, via_script.returncode)
        self.assertEqual(via_module.stdout, via_script.stdout)


if __name__ == "__main__":
    unittest.main()
