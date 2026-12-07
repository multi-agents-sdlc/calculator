"""Application configuration read from environment variables.

Only environment variables are supported: no configuration files and no
third-party dependencies are introduced.
"""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from typing import Final, Mapping

__all__ = [
    "DEFAULT_LOG_LEVEL",
    "LOG_LEVEL_ENV_VAR",
    "LogLevel",
    "load_log_level",
    "parse_log_level",
]

LOG_LEVEL_ENV_VAR: Final[str] = "APP_LOG_LEVEL"
DEFAULT_LOG_LEVEL: Final[int] = logging.INFO


def _known_levels() -> Mapping[str, int]:
    """Map upper-cased logging level names to their numeric value."""

    levels: dict[str, int] = {}
    for name, value in logging.getLevelNamesMapping().items():
        if isinstance(value, int):
            levels[name.upper()] = value
    return levels


@dataclass(frozen=True, slots=True)
class LogLevel:
    """Effective log level plus the raw configuration that produced it."""

    level: int
    raw_value: str | None = None
    is_valid: bool = True

    @property
    def name(self) -> str:
        """Logging level name, e.g. ``INFO``."""

        return logging.getLevelName(self.level)

    @property
    def source(self) -> str:
        """Human readable description of where the level came from."""

        if self.raw_value is None:
            return f"default ({self.name})"
        return f"{LOG_LEVEL_ENV_VAR}={self.raw_value!r}"

    @property
    def warning_message(self) -> str | None:
        """Warning to emit when the configured value was not understood."""

        if self.is_valid:
            return None
        return (
            f"Invalid value {self.raw_value!r} for {LOG_LEVEL_ENV_VAR}; "
            f"falling back to {self.name}."
        )


def parse_log_level(raw_value: str | None) -> LogLevel:
    """Resolve ``raw_value`` into a :class:`LogLevel`.

    A missing, empty or whitespace-only value means "not configured" and
    resolves to :data:`DEFAULT_LOG_LEVEL` without a warning. Any unknown level
    name resolves to :data:`DEFAULT_LOG_LEVEL` and is flagged as invalid so the
    caller can log a warning.
    """

    if raw_value is None:
        return LogLevel(level=DEFAULT_LOG_LEVEL)

    value = raw_value.strip()
    if not value:
        return LogLevel(level=DEFAULT_LOG_LEVEL)

    level = _known_levels().get(value.upper())
    if level is None:
        return LogLevel(level=DEFAULT_LOG_LEVEL, raw_value=value, is_valid=False)
    return LogLevel(level=level, raw_value=value)


def load_log_level(environ: Mapping[str, str] | None = None) -> LogLevel:
    """Read the log level from ``APP_LOG_LEVEL`` in ``environ``.

    ``environ`` defaults to :data:`os.environ` and can be injected in tests.
    """

    source = os.environ if environ is None else environ
    return parse_log_level(source.get(LOG_LEVEL_ENV_VAR))
