"""Testes que garantem que o README.md descreve a aplicação real.

Um novo utilizador só consegue executar e validar a calculadora se a
documentação estiver correta. Estes testes tratam o README como contrato:

* o comando de arranque e o comando dos testes automatizados estão presentes;
* as cinco opções do menu (adição, subtração, multiplicação, divisão e saída)
  são as mesmas que a aplicação imprime;
* as mensagens de erro documentadas são exatamente as mensagens reais;
* o exemplo de sessão reproduzido no README devolve, de facto, os resultados
  documentados quando é executado sobre a implementação atual;
* os requisitos de ambiente (versão mínima de Python e ausência de
  dependências externas) e a pasta de trabalho estão declarados;
* a tabela de operações descreve cada opção com um exemplo de operandos e o
  resultado que a implementação produz para esse exemplo;
* o exemplo de "Início rápido" (input por pipe) corresponde à saída real;
* o comando de testes aponta para ficheiros que existem no repositório;
* os links internos do índice apontam para secções que existem.

Execução::

    python3 -m unittest discover -s tests -t . -v
"""

import pathlib
import re
import shlex
import unicodedata
import unittest

import calculator

README_PATH = pathlib.Path(__file__).resolve().parent.parent / "README.md"
REPOSITORY_ROOT = README_PATH.parent

START_COMMAND = "python3 calculator.py"
TEST_COMMAND = "python3 -m unittest discover -s tests -t . -v"

PROMPTS = (
    calculator.PROMPT_OPTION,
    calculator.PROMPT_FIRST_OPERAND,
    calculator.PROMPT_SECOND_OPERAND,
)

DOCUMENTED_TEST_MODULES = ("tests.test_calculator", "tests.test_readme")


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


def operations_table_rows(markdown):
    """Mapeia a opção do menu para as células da sua linha da tabela.

    Só considera linhas de tabela cuja primeira célula é uma opção real do
    menu (``0`` a ``4``), ignorando o cabeçalho e o separador.
    """
    valid_options = set(calculator.OPERATIONS) | {calculator.EXIT_OPTION}
    rows = {}
    for line in markdown.splitlines():
        stripped = line.strip()
        if not stripped.startswith("|"):
            continue
        cells = [cell.strip() for cell in stripped.strip("|").split("|")]
        if len(cells) < 5:
            continue
        option = cells[0].strip("` ")
        if option not in valid_options:
            continue
        rows[option] = cells
    return rows


def quick_start_answers(markdown):
    """Extrai as respostas enviadas por pipe no exemplo de "Início rápido"."""
    for language, lines in console_blocks(markdown):
        if language not in ("", "bash", "sh", "console"):
            continue
        for line in lines:
            command = line.strip()
            if command.startswith("$ "):
                command = command[2:]
            if not command.startswith("printf") or "calculator.py" not in command:
                continue
            tokens = shlex.split(command)
            try:
                payload = tokens[tokens.index("printf") + 1]
            except (ValueError, IndexError):  # pragma: no cover - README inválido
                return []
            return payload.encode("utf-8").decode("unicode_escape").splitlines()
    return []


def normalize_anchor(text):
    """Normaliza um título ou um âncora Markdown para comparação.

    Remove acentos e pontuação e troca espaços por hífenes, aproximando a
    convenção de âncoras usada pelos visualizadores de Markdown.
    """
    decomposed = unicodedata.normalize("NFKD", text.strip().lower())
    without_diacritics = "".join(
        character for character in decomposed if not unicodedata.combining(character)
    )
    without_punctuation = re.sub(r"[^\w\s-]", "", without_diacritics)
    return re.sub(r"\s+", "-", without_punctuation)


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


class ReadmeEnvironmentRequirementsTests(unittest.TestCase):
    """O README declara os requisitos de ambiente para um novo utilizador."""

    def setUp(self):
        self.readme = read_readme()

    def test_declares_the_minimum_python_version(self):
        match = re.search(r"Python 3\.(\d+)\s*(?:ou superior|\+)", self.readme)
        self.assertIsNotNone(
            match, "o README deve indicar a versão mínima de Python suportada"
        )
        self.assertGreaterEqual(
            int(match.group(1)),
            9,
            "a documentação não pode prometer menos do que a versão validada",
        )

    def test_declares_that_no_external_dependencies_are_needed(self):
        self.assertIn("sem dependências externas", self.readme)

    def test_documents_the_start_command_from_the_repository_root(self):
        self.assertIn(START_COMMAND, self.readme)
        self.assertTrue(
            (REPOSITORY_ROOT / "calculator.py").is_file(),
            "o comando documentado tem de apontar para um módulo que existe",
        )


class ReadmeOperationsTableTests(unittest.TestCase):
    """A tabela do README descreve cada operação com um exemplo verificável."""

    def setUp(self):
        self.readme = read_readme()
        self.rows = operations_table_rows(self.readme)

    def test_table_has_a_row_for_each_operation(self):
        for option, (label, _) in calculator.OPERATIONS.items():
            with self.subTest(option=option, label=label):
                self.assertIn(
                    option, self.rows, f"falta a linha da opção {option} ({label})"
                )
                self.assertIn(label, self.rows[option][1].lower())

    def test_table_has_a_row_for_the_exit_option(self):
        row = self.rows.get(calculator.EXIT_OPTION)
        self.assertIsNotNone(row, "falta a linha da opção de saída")
        self.assertIn("saída", row[1].lower())
        self.assertIn("termina", " ".join(row).lower())

    def test_each_operation_row_shows_operands_and_result(self):
        for option, (label, _) in calculator.OPERATIONS.items():
            cells = self.rows[option]
            operands = re.findall(r"`([^`]+)`", cells[3])
            result = re.findall(r"`([^`]+)`", cells[4])
            with self.subTest(option=option, label=label):
                self.assertEqual(
                    len(operands), 2, "a linha deve exemplificar dois operandos"
                )
                self.assertEqual(
                    len(result), 1, "a linha deve exemplificar o resultado"
                )

    def test_documented_examples_match_the_implementation(self):
        for option, (label, operation) in calculator.OPERATIONS.items():
            cells = self.rows[option]
            first, second = re.findall(r"`([^`]+)`", cells[3])
            (documented,) = re.findall(r"`([^`]+)`", cells[4])
            expected = calculator.format_result(operation(float(first), float(second)))
            with self.subTest(option=option, label=label):
                self.assertEqual(
                    documented,
                    expected,
                    f"o exemplo documentado de {label} não corresponde ao resultado real",
                )

    def test_documents_the_exit_option_ends_without_error(self):
        lowered = self.readme.lower()
        self.assertIn("termina com código de saída", lowered)
        self.assertIn(calculator.FAREWELL_MESSAGE.lower(), lowered)

    def test_documents_that_the_application_recovers_from_errors(self):
        lowered = self.readme.lower()
        self.assertIn("volta ao menu", lowered)
        self.assertIn("nunca termina", lowered)


class ReadmeQuickStartTests(unittest.TestCase):
    """O exemplo de "Início rápido" reproduz a saída real da aplicação."""

    def test_quick_start_pipe_matches_the_implementation(self):
        answers = quick_start_answers(read_readme())
        self.assertTrue(answers, "o README deve documentar um exemplo por pipe")

        collected = []
        exit_code = calculator.run(FakeInput(answers), collected.append, collected.append)
        produced = "\n".join(collected)

        self.assertEqual(
            exit_code, 0, "o exemplo de início rápido deve terminar sem erro"
        )
        results = [
            line.strip()
            for line in produced.splitlines()
            if line.strip().startswith("Resultado da ")
        ]
        self.assertTrue(results, "o exemplo de início rápido deve calcular um resultado")

        readme = read_readme()
        for line in results:
            with self.subTest(line=line):
                self.assertIn(line, readme, "o README deve mostrar o resultado real")

        self.assertIn(calculator.FAREWELL_MESSAGE, produced)


class ReadmeTestCommandTests(unittest.TestCase):
    """O comando de testes documentado aponta para ficheiros existentes."""

    def setUp(self):
        self.readme = read_readme()

    def test_documented_test_command_targets_the_tests_directory(self):
        match = re.search(r"-m unittest discover -s (\S+) -t (\S+)", self.readme)
        self.assertIsNotNone(match, "o README deve documentar o discover dos testes")
        tests_dir = REPOSITORY_ROOT / match.group(1)
        with self.subTest(directory=tests_dir.name):
            self.assertTrue(tests_dir.is_dir(), "a pasta dos testes não existe")

        discovered = sorted(path.name for path in tests_dir.glob("test_*.py"))
        self.assertIn("test_calculator.py", discovered)

    def test_documents_the_test_modules_that_exist(self):
        for module in DOCUMENTED_TEST_MODULES:
            module_path = REPOSITORY_ROOT / (module.replace(".", "/") + ".py")
            with self.subTest(module=module):
                self.assertIn(module, self.readme)
                self.assertTrue(
                    module_path.is_file(),
                    f"{module} é documentado mas não existe",
                )


class ReadmeTableOfContentsTests(unittest.TestCase):
    """O índice do README não tem links quebrados."""

    def test_every_index_link_points_to_an_existing_section(self):
        readme = read_readme()
        anchors = [
            normalize_anchor(match.group(2))
            for match in re.finditer(
                r"^\s*[-*]\s+\[[^\]]+\]\(#([^)]+)\)", readme, re.MULTILINE
            )
        ]
        self.assertTrue(anchors, "o README deve ter um índice navegável")

        headings = re.findall(r"^#{1,6}\s+(.+)$", readme, re.MULTILINE)
        sections = {normalize_anchor(heading) for heading in headings}

        for anchor in anchors:
            with self.subTest(anchor=anchor):
                self.assertIn(anchor, sections)


if __name__ == "__main__":
    unittest.main()
