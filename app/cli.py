"""Command line interface for the console application."""

import argparse
import logging
from collections.abc import Sequence

from app import APP_NAME, __version__
from app.config import ALLOWED_LOG_LEVELS, configure_logging

DESCRIPTION = "Console application skeleton for the calculator project."
LOGGER_NAME = "app"
EXIT_SUCCESS = 0


def build_parser() -> argparse.ArgumentParser:
    """Build the argument parser used by the console entry point."""
    parser = argparse.ArgumentParser(prog=APP_NAME, description=DESCRIPTION)
    parser.add_argument(
        "--version",
        action="version",
        version=f"{APP_NAME} {__version__}",
        help="show the application version and exit",
    )
    parser.add_argument(
        "--log-level",
        metavar="LEVEL",
        type=str.upper,
        choices=ALLOWED_LOG_LEVELS,
        default=None,
        help="override the APP_LOG_LEVEL environment variable (choices: %(choices)s)",
    )
    parser.add_argument(
        "command",
        nargs="?",
        default=None,
        help="optional command to run; without it the application only boots",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    """Run the application and return the process exit code."""
    parser = build_parser()
    args = parser.parse_args(argv)

    effective_level = configure_logging(level=args.log_level)
    logger = logging.getLogger(LOGGER_NAME)

    logger.debug("effective log level: %s", effective_level)
    logger.info("%s %s started", APP_NAME, __version__)
    if args.command is not None:
        logger.info("received command: %s", args.command)

    return EXIT_SUCCESS
