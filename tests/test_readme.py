"""Testes que garantem que o README.md descreve a aplicação real.

Um novo utilizador só consegue executar e validar a calculadora se a
documentação estiver correta. Estes testes tratam o README como contrato:

* o comando de arranque e o comando dos testes automatizados estão presentes;
* as cinco opções do menu (adição, subtração, multiplicação, divisão e saída)
  são as mesmas que a aplicação imprime;
* as mensagens de erro documentadas são exatamente as mensagens reais;
* o exemplo de sessão reproduzido no README devolve, de facto, os resultados
  documentados quando é executado sobre a implementação atual.

Execução::

    python3 -m unittest discover -s tests -t . -v
"""

import pathlib
import unittest

import calculator

README_PATH = pathlib.Path(__file__).resolve().parent.parent / "README.md"

START_COMMAND = "python3 calculator.py"
TEST_COMMAND = "python3 -m unittest discover -s tests -t . -v"

PROMPTS = (
    calculator.PROMPT_OPTION,
    calculator.PROMPT_FIRST_OPERAND,
    calculator.PROMPT_SECOND_OPERAND,
)


class FakeInput:
    """Substitui ``input()`` devolvendo respostas pré-definidas.

    Quando as respostas acabam levanta ``EOFError``, tal como o ``input()``
    real no fim do stream.
    """

    def __init__(self, answers):
        self._answers = list(answers)
        self.prompts = []

    def __call__(self, prompt=""):
        self.prompts.append(prompt)
        if not self._answers:
            raise EOFError("fim de input")
        return self._answers.pop(0)


def read_readme():
    """Devolve o conteúdo do README na raiz do repositório."""
    return README_PATH.read_text(encoding="utf-8")


def console_blocks(markdown):
    """Devolve ``(linguagem, linhas)`` de cada bloco de código do Markdown."""
    blocks = []
    language = ""
    current = None
    for line in markdown.splitlines():
        stripped = line.strip()
        if stripped.startswith("```"):
            if current is None:
                language = stripped[3:].strip()
                current = []
            else:
                blocks.append((language, current))
                current = None
        elif current is not None:
            current.append(line)
    return blocks


class ReadmeExecutionTests(unittest.TestCase):
    """O README permite iniciar a aplicação e correr os testes."""

    def setUp(self):
        self.readme = read_readme()

    def test_readme_is_not_empty(self):
        self.assertTrue(self.readme.strip(), "o README.md não pode estar vazio")

    def test_documents_the_environment_requirements(self):
        self.assertIn("Python 3", self.readme)
        with self.subTest(fragment="raiz do repositório"):
            self.assertIn("raiz do repositório", self.readme)

    def test_documents_the_command_to_start_the_calculator(self):
        self.assertIn(START_COMMAND, self.readme)

    def test_documents_the_command_to_run_the_automated_tests(self):
        self.assertIn(TEST_COMMAND, self.readme)

    def test_documents_every_menu_option(self):
        for line in calculator.MENU.splitlines():
            if not line.strip():
                continue
            with self.subTest(line=line):
                self.assertIn(line.strip(), self.readme)

    def test_documents_each_operation_and_the_exit_option(self):
        lowered = self.readme.lower()
        for label in ("adição", "subtração", "multiplicação", "divisão", "sair"):
            with self.subTest(label=label):
                self.assertIn(label, lowered)

    def test_documents_the_real_error_messages(self):
        for message in (
            calculator.DIVISION_BY_ZERO_ERROR,
            calculator.INVALID_OPTION_ERROR,
            calculator.INVALID_NUMBER_ERROR,
            calculator.FAREWELL_MESSAGE,
        ):
            with self.subTest(message=message):
                self.assertIn(message, self.readme)


class ReadmeExampleSessionTests(unittest.TestCase):
    """O exemplo de sessão do README corresponde à execução real."""

    def _documented_session(self):
        """Extrai ``(respostas, saída_esperada)`` do bloco de sessão do README."""
        for language, lines in console_blocks(read_readme()):
            if not any(calculator.PROMPT_OPTION in line for line in lines):
                continue
            if language not in ("console", ""):
                continue
            answers = []
            expected = []
            for line in lines:
                if line.startswith("$ "):
                    continue
                for prompt in PROMPTS:
                    if line.startswith(prompt):
                        answers.append(line[len(prompt):].strip())
                        break
                else:
                    if line.strip():
                        expected.append(line.strip())
            return answers, expected
        self.fail("o README não contém um exemplo de sessão da calculadora")

    def test_example_session_has_documented_inputs_and_outputs(self):
        answers, expected = self._documented_session()

        self.assertTrue(answers, "o exemplo de sessão não tem entradas")
        self.assertTrue(expected, "o exemplo de sessão não tem saídas")

    def test_example_session_matches_the_implementation(self):
        answers, expected = self._documented_session()

        collected = []
        exit_code = calculator.run(FakeInput(answers), collected.append, collected.append)
        produced = [line.strip() for line in "\n".join(collected).splitlines()]

        self.assertEqual(exit_code, 0, "a sessão documentada deve terminar sem erro")
        for line in expected:
            with self.subTest(line=line):
                self.assertIn(line, produced)

    def test_example_session_shows_a_successful_addition(self):
        answers, _ = self._documented_session()

        collected = []
        calculator.run(FakeInput(answers), collected.append, collected.append)

        self.assertIn("Resultado da adição: 20", "\n".join(collected))

    def test_example_session_demonstrates_error_recovery(self):
        answers, _ = self._documented_session()

        collected = []
        calculator.run(FakeInput(answers), collected.append, collected.append)
        transcript = "\n".join(collected)

        self.assertIn(calculator.DIVISION_BY_ZERO_ERROR, transcript)
        self.assertIn(calculator.INVALID_OPTION_ERROR, transcript)
        self.assertIn(calculator.FAREWELL_MESSAGE, transcript)


if __name__ == "__main__":
    unittest.main()
