"""Fixtures partilhadas pelos testes.

Os testes não acedem à rede nem escrevem fora de diretórios temporários. O
ambiente e o logger raiz são isolados para que cada teste seja independente da
ordem de execução.
"""

from __future__ import annotations

import logging
from collections.abc import Iterator

import pytest

from app.config import ENV_LOG_LEVEL
from app.logging_setup import is_app_handler


@pytest.fixture(autouse=True)
def isolated_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    """Garante que ``APP_LOG_LEVEL`` não vaza do ambiente do runner."""
    monkeypatch.delenv(ENV_LOG_LEVEL, raising=False)


@pytest.fixture(autouse=True)
def isolated_root_logger() -> Iterator[None]:
    """Repõe o logger raiz no estado inicial depois de cada teste."""
    root = logging.getLogger()
    original_level = root.level
    original_handlers = list(root.handlers)

    yield

    for handler in list(root.handlers):
        if handler in original_handlers:
            continue
        root.removeHandler(handler)
        if is_app_handler(handler):
            handler.close()
    root.setLevel(original_level)
