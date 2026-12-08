"""Testes da estrutura base do repositório e do pacote."""

from __future__ import annotations

import re
import tomllib
import unittest
from pathlib import Path

import app
from app import __main__ as app_main

REPO_ROOT = Path(__file__).resolve().parents[1]


class PackageLayoutTests(unittest.TestCase):
    """Layout `src/` e metadados do pacote."""

    def test_versao_em_formato_semver(self) -> None:
        self.assertIsNotNone(re.fullmatch(r"\d+\.\d+\.\d+", app.__version__))

    def test_arvore_de_pacote_existe(self) -> None:
        for relative in (
            "src/app/__init__.py",
            "src/app/__main__.py",
            "src/app/cli.py",
            "src/app/logging_config.py",
        ):
            with self.subTest(ficheiro=relative):
                self.assertTrue((REPO_ROOT / relative).is_file())

    def test_modulo_main_delega_no_cli(self) -> None:
        self.assertTrue(hasattr(app_main, "main"))

    def test_pyproject_declara_script_e_versao_dinamica(self) -> None:
        data = tomllib.loads((REPO_ROOT / "pyproject.toml").read_text(encoding="utf-8"))

        self.assertEqual(data["project"]["requires-python"], ">=3.11")
        self.assertEqual(data["project"]["scripts"]["app"], "app.cli:main")
        self.assertEqual(data["project"]["dynamic"], ["version"])
        self.assertEqual(
            data["tool"]["setuptools"]["package-dir"],
            {"": "src"},
        )
        self.assertEqual(
            data["tool"]["setuptools"]["dynamic"]["version"],
            {"attr": "app.__version__"},
        )
        self.assertEqual(data["project"].get("dependencies", []), [])

    def test_gitignore_cobre_entradas_obrigatorias(self) -> None:
        lines = {
            line.strip()
            for line in (REPO_ROOT / ".gitignore").read_text(encoding="utf-8").splitlines()
            if line.strip() and not line.strip().startswith("#")
        }

        for pattern in (".venv/", "venv/", "__pycache__/", ".pytest_cache/", "build/", "dist/"):
            with self.subTest(pattern=pattern):
                self.assertIn(pattern, lines)

    def test_nao_existem_ficheiros_de_configuracao_pessoal_versionados(self) -> None:
        for relative in (".env", ".env.local", "secrets.json"):
            with self.subTest(ficheiro=relative):
                self.assertFalse((REPO_ROOT / relative).exists())

    def test_readme_documenta_instalacao_execucao_e_testes(self) -> None:
        readme = (REPO_ROOT / "README.md").read_text(encoding="utf-8")

        self.assertIn("pip install -e .", readme)
        self.assertIn("python -m app --help", readme)
        self.assertIn("python -m unittest discover -s tests", readme)
        self.assertIn("APP_LOG_LEVEL", readme)


if __name__ == "__main__":
    unittest.main()
