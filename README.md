# calculator

Aplicação de consola em Python 3.11+ para cálculo, com layout de pacote (`app/`),
ponto de entrada CLI, configuração de logging base e suíte de testes.

## Requisitos

- Python 3.11 ou superior
- `pip` (incluído no `venv`)

## Instalação

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -e .                 # instala o pacote (sem dependências de runtime)
pip install -e ".[dev]"          # instala também as ferramentas de desenvolvimento
```

O extra `dev` inclui `pytest` e `ruff`. Verificação rápida:

```bash
pytest --version
ruff --version
```

## Execução

O comando de consola (`[project.scripts]`) e o `app/__main__.py` são adicionados
pela task de implementação do CLI. Quando estiverem disponíveis, os comandos
suportados são:

```bash
<comando> --help        # descrição da aplicação e lista de opções
<comando> --version     # versão declarada nos metadados do pacote
python -m app --help    # equivalente, através do módulo
```

Uma opção desconhecida escreve a mensagem de utilização em `stderr` e termina
com código de saída `2`.

## Configuração de logging

O nível de log é lido da variável de ambiente `APP_LOG_LEVEL`:

```bash
APP_LOG_LEVEL=DEBUG python -m app
```

- Os valores aceites são os níveis standard de `logging` (`DEBUG`, `INFO`,
  `WARNING`, `ERROR`, `CRITICAL`). A comparação não distingue maiúsculas de
  minúsculas.
- O valor por omissão é `INFO`.
- Um valor inválido produz um aviso e o nível efetivo recai em `INFO`, sem
  interromper a execução.
- Os registos são escritos em `stderr` com timestamp, nível e nome do logger.

## Testes e qualidade

```bash
pytest            # corre a suíte em tests/ (sem acesso à rede)
ruff check .      # análise estática
```

A configuração das ferramentas vive no `pyproject.toml`:

- `[tool.pytest.ini_options]` — `testpaths = ["tests"]` e `pythonpath = ["."]`,
  pelo que `pytest` funciona tanto com o pacote instalado como a partir da raiz.
- `[tool.ruff]` — `target-version = "py311"` e `line-length = 100`.

Nesta fase a suíte pode não recolher testes de aplicação; os testes presentes
validam apenas a configuração do pacote e das ferramentas.
