# calculator

Esqueleto inicial de uma aplicacao de consola em Python, com estrutura de diretorios
(`src/` layout), empacotamento via `pyproject.toml`, ponto de entrada CLI (`argparse`),
logging para `stderr` e testes base.

## Pre-requisitos

- Python 3.11 ou superior (`python3 --version`)
- `pip` e `venv` disponiveis no ambiente

## Instalacao (modo editavel)

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -e ".[dev]"
```

Apos a instalacao, o comando de consola `calculator` fica disponivel no `PATH` do
ambiente virtual ativo.

## Execucao

```bash
calculator          # mostra a ajuda (descricao + opcoes) e termina com codigo 0
calculator --help
calculator --version
calculator -v       # diagnostico em nivel INFO, escrito em stderr
calculator -vv      # diagnostico em nivel DEBUG, escrito em stderr
```

Tambem e possivel executar sem instalar o script de consola:

```bash
python -m calculator
```

Argumentos invalidos produzem uma mensagem de erro clara em `stderr` e um codigo de
saida diferente de 0, sem stack trace nao tratado.

## Testes

```bash
pytest
```

Os testes cobrem o carregamento do ponto de entrada (`calculator.cli:main`, incluindo
`python -m calculator`), o parsing de argumentos, a separacao entre `stdout` e o
logging em `stderr` e a propria configuracao de lint/formatacao.

## Lint e formatacao (ruff)

O projeto usa [ruff](https://docs.astral.sh/ruff/) e a configuracao vive no
`pyproject.toml` (`[tool.ruff]`, `[tool.ruff.lint]` e `[tool.ruff.format]`):
`line-length = 100`, `target-version = "py311"` e as regras base `E`, `F`, `I`.

```bash
ruff check .           # lint (deve terminar com codigo de saida 0)
ruff format --check .  # verifica formatacao (nao deve reportar ficheiros a reformatar)
ruff format .          # aplica formatacao
ruff check --fix .     # corrige automaticamente o que for seguro
```

Ambos os comandos de verificacao correm sem violacoes no codigo existente e devem ser
executados antes de abrir um Pull Request. Ver tambem [CONTRIBUTING.md](CONTRIBUTING.md).

## Estrutura

```
.
├── pyproject.toml
├── README.md
├── CONTRIBUTING.md
├── src/
│   └── calculator/
│       ├── __init__.py
│       ├── __main__.py
│       └── cli.py
└── tests/
    ├── test_cli.py
    └── test_ruff_config.py
```
