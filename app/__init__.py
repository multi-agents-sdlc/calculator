"""Calculator console application package.

This module only declares the package and exposes the version declared in the
distribution metadata. The command line interface (``app/__main__.py`` and the
``[project.scripts]`` entry point) and the logging configuration are added by
the CLI implementation task.
"""

from __future__ import annotations

from importlib.metadata import PackageNotFoundError, version

__all__ = ["__version__"]

DISTRIBUTION_NAME = "calculator"


def _read_version() -> str:
    """Return the installed distribution version, or a safe fallback."""
    try:
        return version(DISTRIBUTION_NAME)
    except PackageNotFoundError:  # pragma: no cover - only without installation
        return "0.0.0"


__version__ = _read_version()
