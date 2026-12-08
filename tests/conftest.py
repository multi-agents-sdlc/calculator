"""Fixtures partilhadas pela suite de testes.

A suite é intencionalmente auto-contida: não usa rede, não lê ficheiros de
dados reais e não depende de estado global deixado por outros testes.
"""

from __future__ import annotations

import logging
from collections.abc import Iterator

import pytest


@pytest.fixture(autouse=True)
def _restore_root_logger() -> Iterator[None]:
    """Repõe handlers e nível do logger raiz após cada teste.

    ``configure_logging`` usa ``force=True`` e associa um ``StreamHandler`` ao
    ``stderr`` capturado pelo pytest; sem esta reposição, handlers de testes
    anteriores ficariam ativos e apontariam para buffers já fechados.
    """
    root = logging.getLogger()
    original_handlers = list(root.handlers)
    original_level = root.level

    yield

    for handler in list(root.handlers):
        if handler not in original_handlers:
            root.removeHandler(handler)
            handler.close()
    for handler in original_handlers:
        if handler not in root.handlers:
            root.addHandler(handler)
    root.setLevel(original_level)
