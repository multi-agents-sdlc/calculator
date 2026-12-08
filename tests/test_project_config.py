"""Testes de configuração do projeto: metadados, extras e ferramentas de qualidade.

Validam que ``pyproject.toml`` expõe o contrato mínimo de instalação
reproduzível (metadados, extra ``dev``, configuração de pytest e ruff) e que a
configuração funciona de facto (o pacote é importável via ``pythonpath``).
Não há acesso à rede nem escrita fora de diretórios temporários.
"""

from __future__ import annotations

import re
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PYPROJECT = ROOT / "pyproject.toml"

# Formato PEP 440 simplificado: 0.1.0, 1.2.3, 1.2.3rc1, 1.2.3.dev0 ...
_VERSION_PATTERN = re.compile(r"^\d+(\.\d+)+([.\-]?(a|b|rc|post|dev)\d+)?$")
# "pytest>=8.0" / "ruff[extra]>=0.6" -> "pytest" / "ruff"
_REQUIREMENT_NAME = re.compile(r"^[A-Za-z0-9._-]+")


def _read_pyproject() -> dict:
    return tomllib.loads(PYPROJECT.read_text(encoding="utf-8"))


def _requirement_names(requirements: list[str]) -> set[str]:
    names: set[str] = set()
    for requirement in requirements:
        match = _REQUIREMENT_NAME.match(requirement.strip())
        assert match is not None, f"requisito inválido em pyproject.toml: {requirement!r}"
        names.add(match.group(0).lower())
    return names


def test_pyproject_existe() -> None:
    assert PYPROJECT.is_file(), "pyproject.toml deve existir na raiz do repositório"


def test_build_system_usa_setuptools() -> None:
    build_system = _read_pyproject()["build-system"]

    assert build_system["build-backend"] == "setuptools.build_meta"
    assert build_system["requires"], "build-system.requires não pode estar vazio"


def test_metadados_obrigatorios_do_projeto() -> None:
    project = _read_pyproject()["project"]

    assert project["name"] == "calculator"
    assert project["description"].strip(), "description é obrigatória nos metadados"
    assert _VERSION_PATTERN.match(project["version"]), (
        f"versão inválida nos metadados: {project['version']!r}"
    )
    assert project["requires-python"] == ">=3.11"
    assert project.get("readme") == "README.md"


def test_sem_dependencias_de_runtime_obrigatorias() -> None:
    project = _read_pyproject()["project"]

    assert project["dependencies"] == [], (
        "nesta fase não existem dependências de runtime obrigatórias"
    )


def test_extra_dev_declara_pytest_e_ruff() -> None:
    extras = _read_pyproject()["project"]["optional-dependencies"]

    assert "dev" in extras, "o extra 'dev' é obrigatório para as ferramentas de qualidade"
    names = _requirement_names(extras["dev"])
    assert "pytest" in names, "o extra 'dev' deve declarar pytest"
    assert "ruff" in names, "o extra 'dev' deve declarar ruff"


def test_configuracao_do_pytest() -> None:
    ini_options = _read_pyproject()["tool"]["pytest"]["ini_options"]

    assert ini_options["testpaths"] == ["tests"]
    assert "src" in ini_options["pythonpath"], (
        "pythonpath deve incluir src/ para que 'import app' funcione sem instalação"
    )
    assert "--strict-config" in ini_options["addopts"].split()
    assert "--strict-markers" in ini_options["addopts"].split()
    assert (ROOT / "tests").is_dir(), "testpaths aponta para uma diretoria inexistente"


def test_configuracao_do_ruff() -> None:
    ruff_config = _read_pyproject()["tool"]["ruff"]

    assert re.fullmatch(r"py3\d+", ruff_config["target-version"]), (
        f"target-version inválida: {ruff_config['target-version']!r}"
    )
    assert isinstance(ruff_config["line-length"], int)
    assert ruff_config["line-length"] > 0
    assert ruff_config["lint"]["select"], "ruff deve ter pelo menos uma regra ativa"


def test_layout_de_pacote_em_src() -> None:
    setuptools_config = _read_pyproject()["tool"]["setuptools"]

    assert setuptools_config["package-dir"] == {"": "src"}
    assert setuptools_config["packages"]["find"]["where"] == ["src"]
    assert (ROOT / "src" / "app" / "__init__.py").is_file()


def test_versao_da_aplicacao_acompanha_metadados() -> None:
    import app

    declarada = _read_pyproject()["project"]["version"]

    assert app.__version__ == declarada, (
        "app.__version__ deve refletir a versão declarada em pyproject.toml"
    )
