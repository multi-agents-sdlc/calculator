"""Logging setup for console applications.

All application logs are written to ``stderr`` so that ``stdout`` stays clean
and can be redirected or piped without mixing diagnostics into the payload.
"""

from __future__ import annotations

import logging
import sys
from typing import Final

__all__ = ["DATE_FORMAT", "LOG_FORMAT", "configure_logging"]

LOG_FORMAT: Final[str] = "%(asctime)s %(levelname)s %(name)s %(message)s"
DATE_FORMAT: Final[str] = "%Y-%m-%dT%H:%M:%S"

# Marker used to recognise handlers owned by this module, so repeated calls
# replace them instead of stacking duplicates.
_HANDLER_FLAG: Final[str] = "_app_console_handler"


class _StderrHandler(logging.StreamHandler):
    """``StreamHandler`` that always writes to the current ``sys.stderr``.

    Resolving the stream lazily keeps output correct when ``sys.stderr`` is
    replaced (pytest capture, redirections) after the handler was created.
    """

    @property
    def stream(self) -> object:  # type: ignore[override]
        return sys.stderr

    @stream.setter
    def stream(self, value: object) -> None:
        # The stream is always resolved from ``sys.stderr`` at emit time.
        return None


def _is_app_handler(handler: logging.Handler) -> bool:
    return bool(getattr(handler, _HANDLER_FLAG, False))


def configure_logging(level: int = logging.INFO) -> logging.Logger:
    """Configure the root logger to write to ``stderr``.

    Calling this function more than once in the same process is safe: handlers
    created by previous calls are removed first, so every record is emitted
    exactly once.

    Returns the configured root logger.
    """

    root = logging.getLogger()

    for handler in list(root.handlers):
        if _is_app_handler(handler):
            root.removeHandler(handler)
            handler.close()

    handler = _StderrHandler()
    handler.setLevel(level)
    handler.setFormatter(logging.Formatter(LOG_FORMAT, DATE_FORMAT))
    setattr(handler, _HANDLER_FLAG, True)

    root.addHandler(handler)
    root.setLevel(level)
    return root
