# calculator

Aplicação de consola em Python do projeto Calculator.

Este repositório usa o *layout* `src`:

```
.
├── .gitignore
├── .python-version
├── pyproject.toml
├── README.md
├── src/
│   └── calculator/
│       ├── __init__.py
│       └── __main__.py
└── tests/
    ├── __init__.py
    └── test_package.py
```

## Pré-requisitos

- Python **3.11+** (ver `.python-version`).
- `pip` atualizado e capacidade de criar ambientes virtuais (`venv`).

## Instalação

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install --upgrade pip
pip install -e ".[dev]"
```

A instalação em modo editável torna o pacote `calculator` importável em qualquer
diretório enquanto o ambiente virtual estiver ativo:

```bash
python -c "import calculator; print(calculator.__version__)"
```

> O comando de consola (`[project.scripts]`) é adicionado numa subtask posterior,
> juntamente com o parsing de argumentos. Até lá, o ponto de entrada pode ser
> executado com `python -m calculator`.

## Execução

```bash
python -m calculator
```

## Testes

```bash
pytest
```

## Lint e formatação

```bash
ruff check .
ruff format --check .
```
