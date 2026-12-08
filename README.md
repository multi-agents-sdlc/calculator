# calculator

Aplicação de consola em Python 3.11+.

## Requisitos

- Python 3.11 ou superior;
- `pip` e `venv` (ou `virtualenv`).

## Instalação

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"
```

O extra `dev` instala as ferramentas de qualidade (`pytest`, `ruff`).
Sem dependências de runtime obrigatórias nesta fase.

Verificação rápida após a instalação:

```bash
pytest --version
ruff --version
```

## Testes

```bash
pytest
```

- Os testes vivem em `tests/` (configurado em `[tool.pytest.ini_options]`, `testpaths = ["tests"]`).
- `pythonpath = ["src"]` permite `import app` mesmo sem instalar o pacote.
- A suíte não acede à rede nem escreve fora de diretórios temporários.

## Qualidade de código

```bash
ruff check .
ruff format --check .
```

Configuração em `[tool.ruff]` (`target-version = "py311"`, `line-length = 100`).

## Estrutura

```
pyproject.toml        # metadados, extra dev, pytest, ruff
src/app/              # pacote da aplicação
tests/                # testes (pytest)
```

O ponto de entrada CLI (`[project.scripts]` e `app.__main__`) é adicionado na
task de implementação do CLI.
