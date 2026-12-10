"""Tests for the calculator REPL skeleton (start-up, loop and clean exit)."""

from __future__ import annotations

import io
import unittest
from unittest import mock

import main


def run_repl(text: str) -> tuple[int, str]:
    """Feed *text* to the REPL and return ``(exit_code, captured_output)``."""
    stdout = io.StringIO()
    exit_code = main.run(io.StringIO(text), stdout)
    return exit_code, stdout.getvalue()


class ReplStartupTests(unittest.TestCase):
    def test_prompt_is_shown_and_waiting_for_input(self) -> None:
        exit_code, output = run_repl("")

        self.assertEqual(exit_code, 0)
        self.assertTrue(output.startswith(main.PROMPT))

    def test_end_of_input_terminates_cleanly(self) -> None:
        exit_code, output = run_repl("2\n")

        self.assertEqual(exit_code, 0)
        self.assertEqual(output.count(main.PROMPT), 2)


class ReplExitCommandTests(unittest.TestCase):
    def test_supported_exit_commands_terminate_with_exit_code_zero(self) -> None:
        for command in ("q", "quit", "exit", "sair", "  Q  ", "EXIT", "Sair"):
            with self.subTest(command=command):
                exit_code, output = run_repl(f"  {command}\n")

                self.assertEqual(exit_code, 0)
                # The command stops the loop: the prompt is not shown again.
                self.assertEqual(output, main.PROMPT)

    def test_lines_after_exit_command_are_not_processed(self) -> None:
        exit_code, output = run_repl("q\n9 + 9\n")

        self.assertEqual(exit_code, 0)
        self.assertEqual(output.count(main.PROMPT), 1)


class ReplLoopTests(unittest.TestCase):
    def test_blank_lines_redisplay_prompt_without_error(self) -> None:
        exit_code, output = run_repl("\n   \n\t\nq\n")

        self.assertEqual(exit_code, 0)
        self.assertEqual(output, main.PROMPT * 4)
        self.assertNotIn(main.INVALID_INPUT_MESSAGE, output)

    def test_invalid_input_is_reported_and_loop_keeps_running(self) -> None:
        exit_code, output = run_repl("2 ^ 3\nabc\nq\n")

        self.assertEqual(exit_code, 0)
        self.assertEqual(output.count(main.INVALID_INPUT_MESSAGE), 2)
        self.assertEqual(output.count(main.PROMPT), 3)


class MainEntryPointTests(unittest.TestCase):
    def test_main_returns_zero_after_exit_command(self) -> None:
        with mock.patch("sys.stdin", io.StringIO("exit\n")), mock.patch(
            "sys.stdout", io.StringIO()
        ) as stdout:
            self.assertEqual(main.main(), 0)

        self.assertEqual(stdout.getvalue(), main.PROMPT)

    def test_main_returns_zero_on_keyboard_interrupt(self) -> None:
        stdin = mock.Mock()
        stdin.readline.side_effect = KeyboardInterrupt

        with mock.patch("sys.stdin", stdin), mock.patch("sys.stdout", io.StringIO()):
            self.assertEqual(main.main(), 0)

    def test_main_returns_zero_on_end_of_input(self) -> None:
        with mock.patch("sys.stdin", io.StringIO("")), mock.patch(
            "sys.stdout", io.StringIO()
        ):
            self.assertEqual(main.main(), 0)


if __name__ == "__main__":
    unittest.main()
