import subprocess
import sys
import unittest
from pathlib import Path

RAIZ_PROJETO = Path(__file__).resolve().parents[1]


def executar_modulo(entrada: str, argumentos: list[str] | None = None):
    return subprocess.run(
        [sys.executable, "-m", "calculadora", *(argumentos or [])],
        cwd=RAIZ_PROJETO,
        input=entrada,
        capture_output=True,
        text=True,
        timeout=30,
    )


class InterfaceConsolaTests(unittest.TestCase):
    def test_arranca_e_pede_o_primeiro_operando(self):
        resultado = executar_modulo("2\n+\n3\n")

        self.assertEqual(resultado.returncode, 0, resultado.stderr)
        self.assertIn("Primeiro operando", resultado.stdout)

    def test_le_tres_inputs_e_termina_sem_traceback(self):
        resultado = executar_modulo("2.5\n*\n4\n")

        self.assertEqual(resultado.returncode, 0, resultado.stderr)
        self.assertNotIn("Traceback", resultado.stdout)
        self.assertNotIn("Traceback", resultado.stderr)

    def test_importar_o_modulo_nao_executa_main(self):
        # Se ``main()`` corresse ao importar, a leitura de input bloquearia ou
        # falharia com EOFError, porque o stdin está vazio.
        resultado = subprocess.run(
            [
                sys.executable,
                "-c",
                "import calculadora; import calculadora.__main__",
            ],
            cwd=RAIZ_PROJETO,
            input="",
            capture_output=True,
            text=True,
            timeout=30,
        )

        self.assertEqual(resultado.returncode, 0, resultado.stderr)
        self.assertEqual(resultado.stdout, "")
        self.assertEqual(resultado.stderr, "")


if __name__ == "__main__":
    unittest.main()
