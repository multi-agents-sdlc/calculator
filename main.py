"""Console calculator: executable entry point and REPL skeleton.

Running ``python main.py`` starts an interactive prompt that reads one line at a
time and exits cleanly (exit code ``0``) when the user types one of the exit
commands, presses Ctrl-D or sends Ctrl-C.

Arithmetic evaluation is intentionally out of scope for this iteration: any
non-empty line that is not an exit command is currently answered with an
invalid-input message, so the loop can be exercised end to end without crashing.
"""

from __future__ import annotations

import sys
from typing import TextIO

PROMPT = "> "

EXIT_COMMANDS = frozenset({"q", "quit", "exit", "sair"})

INVALID_INPUT_MESSAGE = (
    "Entrada inválida. Introduza uma expressão como '2 + 3' ou 'q' para sair."
)


def is_exit_command(line: str) -> bool:
    """Return ``True`` when *line* is one of the accepted exit commands."""
    return line.strip().lower() in EXIT_COMMANDS


def evaluate(line: str) -> str:
    """Return the response for a non-empty, non-exit input *line*.

    Placeholder: arithmetic evaluation is implemented in a later iteration.
    """
    return INVALID_INPUT_MESSAGE


def run(stdin: TextIO, stdout: TextIO, prompt: str = PROMPT) -> int:
    """Read lines from *stdin* until an exit command or end of input.

    Returns the process exit code, which is always ``0``: the REPL terminates on
    purpose both for an explicit exit command and for a closed input stream.
    """
    while True:
        stdout.write(prompt)
        stdout.flush()

        raw_line = stdin.readline()
        if raw_line == "":
            # End of input (Ctrl-D or exhausted pipe): leave the loop cleanly.
            stdout.write("\n")
            return 0

        line = raw_line.rstrip("\r\n")
        if is_exit_command(line):
            return 0
        if not line.strip():
            # Blank line: re-present the prompt without raising an error.
            continue

        stdout.write(f"{evaluate(line)}\n")


def main() -> int:
    """Run the calculator REPL against the real standard streams."""
    try:
        return run(sys.stdin, sys.stdout)
    except KeyboardInterrupt:
        sys.stdout.write("\n")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
