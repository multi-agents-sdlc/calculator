"""Testes de scaffolding: layout do repositório, metadados e documentação."""

from __future__ import annotations

import re
from importlib import metadata
from pathlib import Path
import sys
import tomllib
import unittest

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from app import __version__  # noqa: E402  (import após ajuste de sys.path)

SEMVER = re.compile(r"^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.\-]+)?$")


class RepositoryLayoutTests(unittest.TestCase):
    """Confirma a árvore base exigida pela tarefa."""

    def test_required_root_files_exist(self) -> None:
        for name in ("pyproject.toml", ".gitignore", "README.md"):
            with self.subTest(name=name):
                self.assertTrue((ROOT / name).is_file(), f"{name} em falta")

    def test_src_package_tree_exists(self) -> None:
        for name in ("__init__.py", "__main__.py", "cli.py", "logging_config.py"):
            with self.subTest(name=name):
                self.assertTrue((SRC / "app" / name).is_file(), f"src/app/{name} em falta")

    def test_version_is_semver(self) -> None:
        self.assertRegex(__version__, SEMVER)

    def test_version_matches_installed_metadata(self) -> None:
        try:
            installed = metadata.version("app")
        except metadata.PackageNotFoundError:
            self.skipTest("pacote não instalado; correr `pip install -e .`")

        self.assertRegex(installed, SEMVER)
        self.assertEqual(installed, __version__)


class PyprojectMetadataTests(unittest.TestCase):
    """Valida o conteúdo declarativo de ``pyproject.toml``."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.data = tomllib.loads((ROOT / "pyproject.toml").read_text(encoding="utf-8"))

    def test_project_metadata(self) -> None:
        project = self.data["project"]

        self.assertEqual(project["name"], "app")
        self.assertRegex(project["version"], SEMVER)
        self.assertEqual(project["requires-python"], ">=3.11")
        self.assertEqual(project["dependencies"], [])

    def test_console_script_is_declared(self) -> None:
        self.assertEqual(self.data["project"]["scripts"], {"app": "app.cli:main"})

    def test_src_layout_is_configured(self) -> None:
        setuptools_config = self.data["tool"]["setuptools"]

        self.assertEqual(setuptools_config["package-dir"], {"": "src"})
        self.assertEqual(setuptools_config["packages"]["find"]["where"], ["src"])


class GitignoreTests(unittest.TestCase):
    """Garante que os artefactos gerados e segredos não são versionados."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.entries = [
            line.strip()
            for line in (ROOT / ".gitignore").read_text(encoding="utf-8").splitlines()
            if line.strip()
        ]

    def test_required_entries_present(self) -> None:
        required = (
            ".venv/",
            "venv/",
            "__pycache__/",
            ".pytest_cache/",
            "build/",
            "dist/",
            "*.egg-info/",
            ".env",
        )
        for entry in required:
            with self.subTest(entry=entry):
                self.assertIn(entry, self.entries)

    def test_no_credential_files_are_versioned(self) -> None:
        forbidden = (
            ".env",
            ".env.local",
            ".env.production",
            "credentials.json",
            "service-account.json",
            ".netrc",
        )
        for name in forbidden:
            with self.subTest(name=name):
                self.assertFalse((ROOT / name).exists(), f"{name} não deve ser versionado")


class ReadmeTests(unittest.TestCase):
    """A documentação tem de corresponder aos comandos suportados."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.content = (ROOT / "README.md").read_text(encoding="utf-8")

    def test_has_title(self) -> None:
        first_line = self.content.splitlines()[0].strip()

        self.assertTrue(first_line.startswith("# "), first_line)

    def test_documents_install_run_and_tests(self) -> None:
        expected_snippets = (
            "python -m venv .venv",
            "python -m pip install -e .",
            'python -c "import app; print(app.__version__)"',
            "python -m app --help",
            "app --version",
            "python -m unittest discover -v",
            "APP_LOG_LEVEL",
        )
        for snippet in expected_snippets:
            with self.subTest(snippet=snippet):
                self.assertIn(snippet, self.content)


if __name__ == "__main__":
    unittest.main()
