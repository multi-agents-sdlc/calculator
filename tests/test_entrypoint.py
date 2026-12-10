"""Testes da estrutura inicial do projeto e do ponto de entrada executável."""

import contextlib
import importlib
import io
import pathlib
import unittest
from unittest import mock

PROJECT_ROOT = pathlib.Path(__file__).resolve().parent.parent


class ProjectStructureTests(unittest.TestCase):
    def test_entry_point_exists(self):
        self.assertTrue((PROJECT_ROOT / "main.py").is_file())

    def test_dedicated_operations_module_exists(self):
        self.assertTrue((PROJECT_ROOT / "calculator" / "operations.py").is_file())


class EntryPointTests(unittest.TestCase):
    def test_entry_point_imports_without_errors(self):
        module = importlib.import_module("main")
        self.assertTrue(callable(module.main))

    def test_entry_point_returns_exit_code_zero_for_valid_operation(self):
        module = importlib.import_module("main")
        output = io.StringIO()
        with mock.patch("builtins.input", side_effect=["7", "*", "6"]):
            with contextlib.redirect_stdout(output):
                exit_code = module.main()
        self.assertEqual(exit_code, 0)
        self.assertEqual(output.getvalue(), "Resultado: 42\n")


if __name__ == "__main__":
    unittest.main()
