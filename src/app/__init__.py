"""Console application package."""

from __future__ import annotations

from importlib import metadata

from app._version import __version__ as _fallback_version

__all__ = ["DISTRIBUTION_NAME", "get_version", "__version__"]

DISTRIBUTION_NAME = "calculator-app"


def get_version() -> str:
    """Return the version declared in the installed package metadata.

    Falls back to the version bundled with the source tree when the package is
    not installed (for example when running the test suite directly from a
    checkout).
    """

    try:
        return metadata.version(DISTRIBUTION_NAME)
    except metadata.PackageNotFoundError:
        return _fallback_version


__version__ = get_version()
