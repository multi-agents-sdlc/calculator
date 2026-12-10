"""Testes da aplicação de calculadora.

Garante que a raiz do repositório está no ``sys.path`` para que
``python -m unittest discover`` funcione a partir de qualquer diretório
de trabalho, sem depender de ``PYTHONPATH`` nem de dependências externas.
"""

import os
import sys

_REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)
