"""Tests for the packaging and quality-tool configuration.

These tests only read files from the repository (no network access, no writes
outside of pytest temporary directories), so they run on a clean checkout with
the ``dev`` extra installed.
"""

from __future__ import annotations

import re
import tomllib
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
PYPROJECT_PATH = PROJECT_ROOT / "pyproject.toml"
REQUIREMENT_NAME = re.compile(r"^[A-Za-z0-9._-]+")


def load_pyproject() -> dict:
    """Parse ``pyproject.toml`` using the standard library ``tomllib``."""
    with PYPROJECT_PATH.open("rb") as handle:
        return tomllib.load(handle)


def requirement_names(requirements: list[str]) -> set[str]:
    """Return the normalized distribution names of a PEP 508 requirement list."""
    names: set[str] = set()
    for requirement in requirements:
        match = REQUIREMENT_NAME.match(requirement.strip())
        assert match is not None, f"unsupported requirement specifier: {requirement!r}"
        names.add(match.group(0).lower().replace("_", "-"))
    return names


def test_pyproject_file_exists_at_repository_root() -> None:
    assert PYPROJECT_PATH.is_file()


def test_project_metadata_is_declared() -> None:
    project = load_pyproject()["project"]

    assert project["name"]
    assert project["description"]
    assert re.fullmatch(r"\d+\.\d+\.\d+", project["version"]), project["version"]


def test_requires_python_targets_python_311_or_newer() -> None:
    requires_python = load_pyproject()["project"]["requires-python"]

    assert requires_python.startswith(">=")
    minimum = tuple(int(part) for part in requires_python[2:].split(".")[:2])
    assert minimum >= (3, 11), requires_python


def test_no_mandatory_runtime_dependencies() -> None:
    assert load_pyproject()["project"].get("dependencies", []) == []


def test_dev_extra_declares_pytest_and_ruff() -> None:
    extras = load_pyproject()["project"]["optional-dependencies"]

    assert "dev" in extras, sorted(extras)
    assert {"pytest", "ruff"} <= requirement_names(extras["dev"])


def test_pytest_uses_tests_directory_and_repository_on_sys_path() -> None:
    pytest_options = load_pyproject()["tool"]["pytest"]

    assert pytest_options["testpaths"] == ["tests"]
    assert "." in pytest_options["pythonpath"]
    assert (PROJECT_ROOT / "tests").is_dir()


def test_ruff_targets_py311_with_a_line_length() -> None:
    ruff_options = load_pyproject()["tool"]["ruff"]

    assert ruff_options["target-version"] == "py311"
    assert isinstance(ruff_options["line-length"], int)
    assert ruff_options["line-length"] > 0


def test_app_package_is_importable_and_exposes_a_version() -> None:
    import app

    assert app.__version__
