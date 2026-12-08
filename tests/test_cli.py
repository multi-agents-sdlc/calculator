"""Testes do ponto de entrada CLI."""

from __future__ import annotations

import os
import subprocess
import sys
from importlib.metadata import entry_points, version

import pytest

from app.cli import DESCRIPTION, main


def test_help_imprime_descricao_e_opcoes(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--help"])

    assert excinfo.value.code == 0
    out = capsys.readouterr().out
    assert DESCRIPTION in out
    assert "usage: app" in out
    assert "--version" in out


def test_version_usa_metadados_do_pacote(capsys: pytest.CaptureFixture[str]) -> None:
    versao_declarada = version("app")

    with pytest.raises(SystemExit) as excinfo:
        main(["--version"])

    assert excinfo.value.code == 0
    assert capsys.readouterr().out.strip() == f"app {versao_declarada}"


def test_opcao_desconhecida_termina_com_codigo_2(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as excinfo:
        main(["--desconhecida"])

    assert excinfo.value.code == 2
    err = capsys.readouterr().err
    assert "usage: app" in err
    assert "error:" in err


def test_execucao_sem_argumentos_termina_com_codigo_0(capsys: pytest.CaptureFixture[str]) -> None:
    assert main([]) == 0
    assert "esqueleto pronto" in capsys.readouterr().out


def test_comando_de_consola_e_declarado_nos_metadados() -> None:
    scripts = {ep.name: ep.value for ep in entry_points(group="console_scripts")}

    assert scripts.get("app") == "app.cli:main"


def test_python_m_app_help_funciona() -> None:
    result = subprocess.run(
        [sys.executable, "-m", "app", "--help"],
        capture_output=True,
        text=True,
        check=False,
        env={**os.environ, "APP_LOG_LEVEL": "INFO"},
    )

    assert result.returncode == 0
    assert DESCRIPTION in result.stdout
    assert "--version" in result.stdout
