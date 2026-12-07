"""Single source of truth for the package version.

Kept in a dedicated module so that build backends can read the value without
importing the package (the package reads the installed metadata instead).
"""

from __future__ import annotations

__all__ = ["__version__"]

__version__ = "0.1.0"
