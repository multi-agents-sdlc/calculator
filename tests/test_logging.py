"""Testes da configuração de logging por variável de ambiente."""

from __future__ import annotations

import logging
import re

import pytest

from app.cli import main
from app.logging_config import DEFAULT_LEVEL, ENV_LOG_LEVEL, configure_logging, level_from_env

LINHA_ESPERADA = re.compile(
    r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4} "
    r"(?P<nivel>[A-Z]+) (?P<logger>[a-z_.]+) (?P<msg>.*)$"
)


def test_sem_variavel_usa_info() -> None:
    level, warning = level_from_env({})

    assert level == logging.INFO
    assert level == DEFAULT_LEVEL
    assert warning is None


def test_valor_valido_e_case_insensitive() -> None:
    level, warning = level_from_env({ENV_LOG_LEVEL: "debug"})

    assert level == logging.DEBUG
    assert warning is None


def test_valor_invalido_recaem_info_com_aviso() -> None:
    level, warning = level_from_env({ENV_LOG_LEVEL: "banana"})

    assert level == logging.INFO
    assert warning is not None
    assert ENV_LOG_LEVEL in warning
    assert "banana" in warning


def test_configure_logging_devolve_nivel_efectivo() -> None:
    level = configure_logging(env={ENV_LOG_LEVEL: "WARNING"})

    assert level == logging.WARNING
    assert logging.getLogger().level == logging.WARNING


def test_debug_escreve_em_stderr_com_formato(
    capsys: pytest.CaptureFixture[str], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "DEBUG")

    assert main([]) == 0

    err = capsys.readouterr().err
    linhas = [LINHA_ESPERADA.match(linha) for linha in err.strip().splitlines()]
    assert all(linhas), err
    niveis = [match.group("nivel") for match in linhas if match]
    assert "DEBUG" in niveis
    assert all(match.group("logger") == "app.cli" for match in linhas if match)
    assert "Nível de log efectivo: DEBUG." in err


def test_info_suprime_mensagens_de_debug(
    capsys: pytest.CaptureFixture[str], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "INFO")

    assert main([]) == 0

    err = capsys.readouterr().err
    assert "DEBUG" not in err
    assert "INFO app.cli Aplicação iniciada" in err


def test_nivel_invalido_avisa_e_nao_interrompe(
    capsys: pytest.CaptureFixture[str], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv(ENV_LOG_LEVEL, "banana")

    assert main([]) == 0

    err = capsys.readouterr().err
    assert "WARNING app.logging_config Valor inválido para APP_LOG_LEVEL='banana'" in err
    assert "INFO app.cli Aplicação iniciada" in err
    assert "DEBUG" not in err
