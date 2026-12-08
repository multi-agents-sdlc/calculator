"""Module entry point so that ``python -m app`` behaves like the console script."""

import sys

from app.cli import main

if __name__ == "__main__":
    sys.exit(main())
