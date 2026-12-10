"""Testes de execução do pacote como aplicação de consola."""

import subprocess
import sys
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def executar_modulo(entrada: str) -> "subprocess.CompletedProcess[str]":
    """Corre ``python -m calculadora`` na raiz do projeto com a entrada dada."""
    return subprocess.run(
        [sys.executable, "-m", "calculadora"],
        input=entrada,
        capture_output=True,
        text=True,
        cwd=str(RAIZ),
    )


class CliTests(unittest.TestCase):
    def test_arranca_e_pede_o_primeiro_operando(self):
        resultado = executar_modulo("2\n+\n3\n")

        self.assertIn("Primeiro operando", resultado.stdout)

    def test_tres_inputs_validos_terminam_com_codigo_zero_sem_traceback(self):
        resultado = executar_modulo("2.5\n*\n4\n")

        self.assertEqual(resultado.returncode, 0, resultado.stderr)
        self.assertNotIn("Traceback", resultado.stdout)
        self.assertNotIn("Traceback", resultado.stderr)

    def test_execucoes_repetidas_tem_o_mesmo_comportamento(self):
        primeira = executar_modulo("7\n-\n2\n")
        segunda = executar_modulo("7\n-\n2\n")

        self.assertEqual(primeira.returncode, segunda.returncode)
        self.assertEqual(primeira.stdout, segunda.stdout)

    def test_importar_o_pacote_nao_executa_main(self):
        codigo = (
            "import calculadora\n"
            "import calculadora.app\n"
            "import calculadora.__main__\n"
            "print('importado')\n"
        )

        resultado = subprocess.run(
            [sys.executable, "-c", codigo],
            capture_output=True,
            text=True,
            cwd=str(RAIZ),
            input="",
        )

        self.assertEqual(resultado.returncode, 0, resultado.stderr)
        self.assertEqual(resultado.stdout.strip(), "importado")


if __name__ == "__main__":
    unittest.main()
