"""Logging configuration for the console application.

The effective log level comes from (in order of precedence):

1. an explicit ``level`` argument (``--log-level`` on the command line);
2. the ``APP_LOG_LEVEL`` environment variable;
3. :data:`DEFAULT_LOG_LEVEL` (``INFO``).

An unusable ``APP_LOG_LEVEL`` value never aborts the process: a warning is logged
and the effective level falls back to ``INFO``.
"""

import logging
import os
import sys
from collections.abc import Mapping
from typing import TextIO

LOG_LEVEL_ENV_VAR = "APP_LOG_LEVEL"
DEFAULT_LOG_LEVEL = "INFO"
LOG_FORMAT = "%(asctime)s %(levelname)s %(name)s %(message)s"
DATE_FORMAT = "%Y-%m-%dT%H:%M:%S%z"
CONFIG_LOGGER_NAME = "app.config"
ALLOWED_LOG_LEVELS = ("DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL")

_HANDLER_MARKER = "_app_console_handler"


def normalize_log_level(raw: str | None) -> str | None:
    """Return the canonical level name for *raw*, or ``None`` when unusable."""
    if raw is None:
        return None
    candidate = raw.strip().upper()
    if candidate in ALLOWED_LOG_LEVELS:
        return candidate
    return None


def resolve_log_level(raw: str | None) -> tuple[str, str | None]:
    """Resolve *raw* into an effective level name and an optional warning message.

    ``raw`` is the raw value of ``APP_LOG_LEVEL`` (or ``None`` when unset).
    The second element of the tuple is ``None`` when no warning is needed.
    """
    normalized = normalize_log_level(raw)
    if normalized is not None:
        return normalized, None

    if raw is None or not raw.strip():
        return DEFAULT_LOG_LEVEL, None

    warning = (
        f"Ignoring invalid {LOG_LEVEL_ENV_VAR} value {raw!r}: "
        f"falling back to {DEFAULT_LOG_LEVEL}"
    )
    return DEFAULT_LOG_LEVEL, warning


def build_handler(stream: TextIO | None = None) -> logging.StreamHandler:
    """Build a stderr handler writing timestamp, level and logger name."""
    handler = logging.StreamHandler(stream if stream is not None else sys.stderr)
    handler.setFormatter(logging.Formatter(LOG_FORMAT, DATE_FORMAT))
    setattr(handler, _HANDLER_MARKER, True)
    return handler


def configure_logging(
    level: str | None = None,
    *,
    environ: Mapping[str, str] | None = None,
    stream: TextIO | None = None,
) -> str:
    """Configure root logging and return the effective level name.

    The function is idempotent for the application handler: calling it twice
    replaces the previous console handler instead of stacking a new one, so
    tests and long running processes do not duplicate log lines.
    """
    source = os.environ if environ is None else environ
    raw = level if level is not None else source.get(LOG_LEVEL_ENV_VAR)
    effective, warning = resolve_log_level(raw)

    root = logging.getLogger()
    for existing in list(root.handlers):
        if getattr(existing, _HANDLER_MARKER, False):
            root.removeHandler(existing)
            existing.close()
    root.addHandler(build_handler(stream))
    root.setLevel(effective)

    if warning is not None:
        logging.getLogger(CONFIG_LOGGER_NAME).warning(warning)

    return effective
