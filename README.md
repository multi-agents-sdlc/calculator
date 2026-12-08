# calculator

Aplicação de consola em Python (esqueleto inicial) com estrutura de diretórios,
empacotamento, ponto de entrada CLI, logging e testes base.

## Pré-requisitos

- Python **3.11** ou superior (`python3 --version`).
- `pip` atualizado e a capacidade de criar ambientes virtuais (`venv`).

## Instalação (modo editável)

```console
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install --upgrade pip
pip install -e ".[dev]"
```

Após a instalação, o comando de consola `calculator` fica disponível no `PATH`
do ambiente virtual.

## Execução

```console
calculator              # apresenta a ajuda e termina com código 0
calculator --help       # ajuda detalhada
calculator --version    # versão da aplicação
calculator -v           # aumenta a verbosidade dos diagnósticos (logger, stderr)
calculator -vv          # diagnósticos em nível DEBUG
```

Equivalente a correr via módulo:

```console
python -m calculator
```

### Comportamento e códigos de saída

| Cenário                          | Saída                        | Código |
| -------------------------------- | ---------------------------- | ------ |
| Sem argumentos                   | ajuda em `stdout`            | `0`    |
| `--help` / `--version`           | ajuda / versão em `stdout`   | `0`    |
| Argumento inválido ou opção má   | mensagem de erro em `stderr` | `2`    |

Os diagnósticos de verbosidade são escritos no logger (`stderr`) e nunca se
misturam com a saída normal do programa (`stdout`).

## Testes

```console
pytest
```

A suite está configurada em `[tool.pytest.ini_options]` no `pyproject.toml`
(`testpaths = ["tests"]`, `pythonpath = ["src"]`), pelo que não é necessário
instalar o pacote para a correr. Os testes são auto-contidos: não usam rede nem
dependem de ficheiros de dados reais.

Cobertura (opcional):

```console
pytest --cov=calculator --cov-report=term-missing
```

## Lint e formatação

```console
ruff check .
ruff format --check .
```

## Estrutura do projeto

```text
.
├── pyproject.toml          # empacotamento, entry point, pytest e ruff
├── README.md
├── src/
│   └── calculator/
│       ├── __init__.py     # versão do pacote
│       ├── __main__.py     # python -m calculator
│       └── cli.py          # parser de argumentos, logging e main()
└── tests/
    ├── conftest.py         # fixtures partilhadas (isolamento do logging)
    ├── test_cli.py         # main(), parsing de argumentos e logging
    └── test_project_config.py  # configuração de empacotamento, pytest e README
```
