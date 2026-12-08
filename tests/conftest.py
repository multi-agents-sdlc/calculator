"""Fixtures partilhadas pelos testes.

Os testes não podem depender de estado global deixado por outro teste
(nomeadamente handlers e níveis de logging), pelo que a configuração do root
logger é sempre restaurada no fim de cada teste que a altera.
"""

from __future__ import annotations

import logging
from collections.abc import Iterator

import pytest


@pytest.fixture
def isolated_logging() -> Iterator[None]:
    """Guarda e restaura handlers/níveis do logging durante o teste."""
    root = logging.getLogger()
    previous_handlers = list(root.handlers)
    previous_root_level = root.level

    app_logger = logging.getLogger("app")
    previous_app_level = app_logger.level

    try:
        yield
    finally:
        root.handlers = previous_handlers
        root.setLevel(previous_root_level)
        app_logger.setLevel(previous_app_level)
