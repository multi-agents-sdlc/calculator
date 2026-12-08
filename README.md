# calculator

Aplicação de consola do projeto **calculator**: esqueleto inicial com
empacotamento (`src` layout), ponto de entrada CLI, logging configurável e
testes base.

O contrato de saída é explícito:

- **stdout** → output funcional do programa (ajuda, informação, resultados);
- **stderr** → mensagens de diagnóstico (logging) e erros de utilização.

## Pré-requisitos

- Python **3.11+** (`python3 --version`)
- `pip` atualizado (`python3 -m pip install --upgrade pip`)

## Instalação (modo editável)

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install --upgrade pip
pip install -e ".[dev]"
```

Após a instalação, o comando `calculator` fica disponível no `PATH` do ambiente
virtual ativo (`which calculator`).

## Execução

```bash
calculator            # sem argumentos: apresenta a ajuda, código de saída 0
calculator --help     # ajuda detalhada
calculator --version  # versão da aplicação
calculator info       # informação da aplicação e do ambiente (stdout)
calculator -v info    # idem, com diagnósticos DEBUG em stderr
```

Também é possível executar sem instalar, definindo o `PYTHONPATH`:

```bash
PYTHONPATH=src python -m calculator info
```

## Logging e diagnóstico

- O nível por omissão é `INFO`; `--verbose`/`-v` muda para `DEBUG`.
- Todas as mensagens de log são escritas em **stderr**, com o formato
  `<timestamp ISO-8601> <NÍVEL> <nome do logger> <mensagem>`.
- Logs nunca são escritos em stdout, pelo que
  `calculator info > saida.txt` produz um ficheiro sem linhas de log.
- Erros inesperados são registados com `logger.error` (sem traceback) e o
  processo termina com código `1`. Para depuração local, o traceback pode ser
  incluído nos logs definindo `CALCULATOR_DEBUG_TRACEBACK=1`.

### Códigos de saída

| Código | Significado |
| -----: | ----------- |
| `0` | Sucesso (inclui `--help` e execução sem argumentos) |
| `1` | Erro inesperado durante a execução (registado via logging) |
| `2` | Erro de utilização (argumento inválido, detetado pelo `argparse`) |

## Testes

```bash
pytest
```

A suite cobre o carregamento do ponto de entrada, o parsing de argumentos, a
configuração de logging (níveis, destino e formato), a separação stdout/stderr e
os códigos de saída.

## Lint e formatação

```bash
ruff check .
ruff format --check .
```

## Estrutura

```
src/calculator/
├── __init__.py          # nome e versão da aplicação
├── __main__.py          # python -m calculator
├── cli.py               # parser, execução e códigos de saída
└── logging_config.py    # configuração de logging (stderr, formato, níveis)
tests/
├── conftest.py
├── test_cli.py
├── test_logging_config.py
└── test_packaging.py
```
