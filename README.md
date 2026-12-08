# calculator

Esqueleto executável de uma aplicação de consola em Python (layout `src/`),
com ponto de entrada CLI, configuração de logging por ambiente e testes.

Este repositório contém apenas o scaffolding: não há lógica de negócio nem
dependências externas de runtime.

## Requisitos

- Python 3.11 ou superior
- `pip` disponível no virtualenv ativo

## Instalação (modo editável)

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -e .
```

Após a instalação, o comando de consola `app` fica disponível no `PATH` do
virtualenv e o pacote é importável (`import app`).

## Execução

```bash
# através do módulo (não requer consola no PATH)
python -m app --help

# através do comando de consola instalado
app --help
```

Opções suportadas:

| Opção         | Descrição                                                        |
| ------------- | ---------------------------------------------------------------- |
| `--help`      | Mostra a descrição da aplicação e as opções, e termina com `0`.   |
| `--version`   | Imprime a versão dos metadados do pacote e termina com `0`.       |
| `--log-level` | Nível de logging; sobrepõe `APP_LOG_LEVEL`.                       |

Uma opção desconhecida produz uma mensagem de utilização em `stderr` e código
de saída `2`.

```bash
$ python -m app --version
app 0.1.0

$ python -m app --opcao-inexistente
usage: app [-h] [--version] [--log-level LEVEL]
app: error: unrecognized arguments: --opcao-inexistente
$ echo $?
2
```

## Logging

O nível de log é resolvido por esta ordem: `--log-level` → variável de ambiente
`APP_LOG_LEVEL` → `INFO`. As mensagens são escritas em `stderr` no formato
`timestamp nível logger mensagem`.

```bash
APP_LOG_LEVEL=DEBUG python -m app
APP_LOG_LEVEL=WARNING python -m app
python -m app --log-level DEBUG
```

Níveis aceites: `DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL` (maiúsculas ou
minúsculas). Um valor inválido em `APP_LOG_LEVEL` não interrompe a execução: é
registado um aviso e o nível efetivo recai em `INFO`.

```bash
$ APP_LOG_LEVEL=verboso python -m app
2024-01-01T12:00:00 WARNING app.logging_config Valor inválido para APP_LOG_LEVEL: 'verboso'. A usar INFO.
2024-01-01T12:00:00 INFO app.cli app iniciada.
```

## Testes

A suíte usa apenas a biblioteca padrão (`unittest`), não acede à rede e não
escreve fora de directorias temporárias.

```bash
python -m unittest discover -s tests -v
```

Os testes de integração invocam `python -m app` num subprocesso; para isso
resolvem o pacote a partir de `src/` ou do virtualenv onde `pip install -e .`
foi executado.

## Estrutura

```
.
├── pyproject.toml            # metadados, entry point `app = app.cli:main`
├── README.md
├── .gitignore                # venv, __pycache__, .pytest_cache, build/
├── src/
│   └── app/
│       ├── __init__.py       # __version__ (fonte única de verdade)
│       ├── __main__.py       # suporte a `python -m app`
│       ├── cli.py            # parser e ponto de entrada
│       └── logging_config.py # resolução de APP_LOG_LEVEL e handlers
└── tests/
    ├── test_cli.py
    ├── test_logging_config.py
    └── test_repository.py
```

## Convenções

- A versão é definida uma única vez em `src/app/__init__.py` (`__version__`) e
  lida pelo `pyproject.toml` via `setuptools.dynamic`.
- Nenhum segredo ou configuração pessoal é versionado; ficheiros `.env` e
  artefactos locais estão cobertos pelo `.gitignore`.
