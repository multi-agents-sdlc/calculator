"""Command line entry point for the console application."""

from __future__ import annotations

import argparse
import logging
from typing import Final, Sequence

from app import __version__
from app.config import load_log_level
from app.logging_setup import configure_logging

__all__ = ["DESCRIPTION", "PROGRAM_NAME", "build_parser", "main"]

PROGRAM_NAME: Final[str] = "app"
DESCRIPTION: Final[str] = (
    "Console application skeleton with configurable logging. "
    "The log level is read from the APP_LOG_LEVEL environment variable."
)

logger = logging.getLogger(__name__)


def build_parser() -> argparse.ArgumentParser:
    """Build the argument parser for the application."""

    parser = argparse.ArgumentParser(prog=PROGRAM_NAME, description=DESCRIPTION)
    parser.add_argument(
        "--version",
        action="version",
        version=f"%(prog)s {__version__}",
        help="show the application version and exit",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """Run the application.

    Configuration is applied before any application log is emitted. Argument
    parsing errors are reported by ``argparse`` on stderr with exit code 2.
    """

    parser = build_parser()
    parser.parse_args(argv)

    log_level = load_log_level()
    configure_logging(log_level.level)

    warning = log_level.warning_message
    if warning is not None:
        logger.warning("%s", warning)

    logger.debug("Logging configured at level %s (source: %s).", log_level.name, log_level.source)
    logger.info("%s %s ready.", PROGRAM_NAME, __version__)
    return 0
