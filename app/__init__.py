"""Console application skeleton for the calculator project."""

from importlib import metadata

APP_NAME = "app"
DISTRIBUTION_NAME = "app"
_FALLBACK_VERSION = "0.0.0"


def get_version() -> str:
    """Return the version declared in the installed package metadata."""
    try:
        return metadata.version(DISTRIBUTION_NAME)
    except metadata.PackageNotFoundError:  # pragma: no cover - dev checkout
        return _FALLBACK_VERSION


__version__ = get_version()

__all__ = ["APP_NAME", "DISTRIBUTION_NAME", "__version__", "get_version"]
