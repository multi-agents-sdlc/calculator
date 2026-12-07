"""Configuração partilhada do pytest.

Garante que a raiz do repositório está em ``sys.path`` para que os testes
consigam importar o pacote ``calculator`` independentemente de como o pytest
é invocado (``pytest`` ou ``python -m pytest``).
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent

if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
