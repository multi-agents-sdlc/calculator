"""Testes do ponto de entrada de linha de comando."""

from __future__ import annotations

import io
import logging
import os
import re
import subprocess
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

from app import __version__, cli
from app.logging_config import LOG_LEVEL_ENV_VAR

REPO_ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = REPO_ROOT / "src"


def run_app(
    *args: str,
    env_overrides: dict[str, str] | None = None,
) -> subprocess.CompletedProcess[str]:
    """Executa ``python -m app`` num subprocesso com ambiente controlado."""
    env = os.environ.copy()
    env.pop(LOG_LEVEL_ENV_VAR, None)
    python_path = [str(SRC_DIR)]
    if env.get("PYTHONPATH"):
        python_path.append(env["PYTHONPATH"])
    env["PYTHONPATH"] = os.pathsep.join(python_path)
    if env_overrides:
        env.update(env_overrides)

    return subprocess.run(
        [sys.executable, "-m", "app", *args],
        cwd=str(REPO_ROOT),
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )


class InProcessCliTests(unittest.TestCase):
    """Comportamento observável de ``main`` sem sair do processo."""

    def setUp(self) -> None:
        root = logging.getLogger()
        self._saved_handlers = root.handlers[:]
        self._saved_level = root.level

    def tearDown(self) -> None:
        root = logging.getLogger()
        for handler in root.handlers[:]:
            root.removeHandler(handler)
            handler.close()
        for handler in self._saved_handlers:
            root.addHandler(handler)
        root.setLevel(self._saved_level)

    def invoke(self, argv: list[str]) -> tuple[int, str, str]:
        """Corre ``main`` capturando stdout, stderr e o código de saída."""
        stdout, stderr = io.StringIO(), io.StringIO()
        with redirect_stdout(stdout), redirect_stderr(stderr):
            try:
                code = cli.main(argv)
            except SystemExit as exc:  # argparse termina o processo
                code = exc.code if isinstance(exc.code, int) else 1
        return code, stdout.getvalue(), stderr.getvalue()

    def test_help_tem_descricao_e_opcoes(self) -> None:
        code, stdout, _ = self.invoke(["--help"])

        self.assertEqual(code, 0)
        self.assertIn(cli.DESCRIPTION, stdout)
        self.assertIn("--version", stdout)
        self.assertIn("--log-level", stdout)

    def test_version_imprime_versao_e_sai_com_zero(self) -> None:
        code, stdout, _ = self.invoke(["--version"])

        self.assertEqual(code, 0)
        self.assertIn(__version__, stdout)

    def test_opcao_desconhecida_sai_com_codigo_2_e_erro_em_stderr(self) -> None:
        code, stdout, stderr = self.invoke(["--nao-existe"])

        self.assertEqual(code, 2)
        self.assertEqual(stdout, "")
        self.assertIn("usage:", stderr)
        self.assertIn("--nao-existe", stderr)

    def test_execucao_por_omissao_sai_com_zero(self) -> None:
        code, _, stderr = self.invoke([])

        self.assertEqual(code, 0)
        self.assertIn("INFO", stderr)
        self.assertIn("app.cli", stderr)

    def test_log_level_debug_via_argumento(self) -> None:
        code, _, stderr = self.invoke(["--log-level", "DEBUG"])

        self.assertEqual(code, 0)
        self.assertIn("DEBUG", stderr)


class SubprocessCliTests(unittest.TestCase):
    """Critérios de aceitação verificados sobre o processo real."""

    def test_python_m_app_help_sai_com_zero(self) -> None:
        result = run_app("--help")

        self.assertEqual(result.returncode, 0)
        self.assertIn(cli.DESCRIPTION, result.stdout)
        self.assertIn("--log-level", result.stdout)

    def test_python_m_app_version_usa_metadados_do_pacote(self) -> None:
        result = run_app("--version")

        self.assertEqual(result.returncode, 0)
        self.assertIn(__version__, result.stdout)
        self.assertRegex(result.stdout.strip(), r"\d+\.\d+\.\d+$")

    def test_opcao_desconhecida_termina_com_codigo_2(self) -> None:
        result = run_app("--invalida")

        self.assertEqual(result.returncode, 2)
        self.assertEqual(result.stdout, "")
        self.assertIn("usage:", result.stderr)

    def test_log_level_debug_em_stderr_com_metadados(self) -> None:
        result = run_app(env_overrides={LOG_LEVEL_ENV_VAR: "DEBUG"})

        self.assertEqual(result.returncode, 0)
        self.assertEqual(result.stdout, "")
        self.assertRegex(
            result.stderr,
            r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2} DEBUG app\.cli ",
        )

    def test_log_level_invalido_avisa_e_usa_info(self) -> None:
        result = run_app(env_overrides={LOG_LEVEL_ENV_VAR: "verboso"})

        self.assertEqual(result.returncode, 0)
        self.assertIn("WARNING", result.stderr)
        self.assertIn("APP_LOG_LEVEL", result.stderr)
        self.assertIn("verboso", result.stderr)
        self.assertIn(" INFO app.cli ", result.stderr)
        self.assertNotIn(" DEBUG ", result.stderr)

    def test_import_do_pacote_a_partir_do_src(self) -> None:
        env = os.environ.copy()
        env.pop(LOG_LEVEL_ENV_VAR, None)
        env["PYTHONPATH"] = os.pathsep.join([str(SRC_DIR), env.get("PYTHONPATH", "")]).rstrip(
            os.pathsep
        )

        result = subprocess.run(
            [sys.executable, "-c", "import app; print(app.__version__)"],
            cwd=str(REPO_ROOT),
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )

        self.assertEqual(result.returncode, 0, msg=result.stderr)
        self.assertIsNotNone(re.fullmatch(r"\d+\.\d+\.\d+", result.stdout.strip()))


if __name__ == "__main__":
    unittest.main()
