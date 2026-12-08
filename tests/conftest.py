"""Fixtures partilhadas pelos testes."""

from __future__ import annotations

import logging
from collections.abc import Iterator

import pytest

from calculator.logging_config import ROOT_LOGGER_NAME


@pytest.fixture(autouse=True)
def _reset_app_logging() -> Iterator[None]:
    """Garante que o estado de logging de um teste nao vaza para o seguinte."""
    yield
    logger = logging.getLogger(ROOT_LOGGER_NAME)
    for handler in list(logger.handlers):
        logger.removeHandler(handler)
        handler.close()
    logger.setLevel(logging.NOTSET)
    logger.propagate = True
