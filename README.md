# calculator

Esqueleto executável de uma aplicação de consola em Python: layout de pacote em
`src/`, ponto de entrada CLI, configuração de logging por variável de ambiente,
testes com `pytest` e lint/formatação com `ruff`.

A aplicação não implementa ainda comandos de negócio — apenas expõe a CLI, o
`--help`, o `--version` e o logging base.

## Pré-requisitos

- Python 3.11 ou superior;
- `pip` e `venv` (incluídos na biblioteca padrão).

Confirme as versões antes de instalar:

```bash
python --version        # Python 3.11.x ou superior
python -m pip --version
```

## Instalação

Na raiz do repositório, crie e active um virtualenv e instale o pacote em modo
editável com as dependências de desenvolvimento:

```bash
python -m venv .venv
source .venv/bin/activate          # Windows (PowerShell): .venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"
```

- `pip install -e .` instala apenas a aplicação (sem dependências de runtime além
  da biblioteca padrão).
- O extra `dev` acrescenta `pytest` e `ruff`.

A instalação cria o comando de consola `app` no `PATH` do virtualenv activo.

## Execução

O comando de consola `app` e a invocação modular `python -m app` são
equivalentes:

```bash
app --help
app --version
python -m app --help
```

Sem argumentos, a aplicação imprime a versão e termina com código de saída `0`:

```console
$ app
app 0.1.0 (esqueleto pronto)
```

Opções disponíveis:

| Opção          | Comportamento                                                             |
| -------------- | ------------------------------------------------------------------------- |
| `-h`, `--help` | Imprime a descrição da aplicação e a lista de opções, código de saída `0`. |
| `--version`    | Imprime a versão declarada nos metadados do pacote, código de saída `0`.   |

Uma opção desconhecida produz erro de utilização em `stderr` e código de saída
`2`:

```console
$ app --desconhecida
usage: app [-h] [--version]
app: error: unrecognized arguments: --desconhecida
$ echo $?
2
```

## Configuração

| Variável        | Valores aceites                                                    | Predefinição |
| --------------- | ------------------------------------------------------------------ | ------------ |
| `APP_LOG_LEVEL` | `DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL` (case-insensitive) | `INFO`       |

As mensagens de log são escritas em `stderr` no formato
`<timestamp> <NÍVEL> <logger> <mensagem>`, com timestamp em ISO 8601
(`AAAA-MM-DDTHH:MM:SS±HHMM`).

```console
$ APP_LOG_LEVEL=DEBUG app
2025-01-01T00:00:00+0000 DEBUG app.cli Nível de log efectivo: DEBUG.
2025-01-01T00:00:00+0000 INFO app.cli Aplicação iniciada na versão 0.1.0.
app 0.1.0 (esqueleto pronto)
2025-01-01T00:00:00+0000 INFO app.cli Execução concluída.
```

Um valor inválido não interrompe a execução: é registado um aviso e o nível
efectivo recai em `INFO`.

```console
$ APP_LOG_LEVEL=banana app
2025-01-01T00:00:00+0000 WARNING app.logging_config Valor inválido para APP_LOG_LEVEL='banana'; a usar INFO.
2025-01-01T00:00:00+0000 INFO app.cli Aplicação iniciada na versão 0.1.0.
app 0.1.0 (esqueleto pronto)
2025-01-01T00:00:00+0000 INFO app.cli Execução concluída.
```

## Testes

Com o virtualenv activo e as dependências de desenvolvimento instaladas:

```bash
python -m pytest
```

Os testes correm offline e só escrevem em directórios temporários geridos pelo
`pytest`.

## Lint e formatação

```bash
ruff check .
ruff format --check .
```

Aplicar as correcções automáticas e formatar:

```bash
ruff check --fix .
ruff format .
```

## Estrutura do repositório

```text
.
├── pyproject.toml          # metadados do pacote, dependências, scripts, pytest e ruff
├── README.md
├── src
│   └── app
│       ├── __init__.py     # expõe __version__ a partir dos metadados do pacote
│       ├── __main__.py     # permite `python -m app`
│       ├── cli.py          # parser de argumentos e ponto de entrada `app`
│       └── logging_config.py  # logging base controlado por APP_LOG_LEVEL
└── tests
    ├── conftest.py         # isolamento do estado global de logging
    ├── test_cli.py         # --help, --version, opção inválida, entry point e python -m app
    └── test_logging.py     # APP_LOG_LEVEL válido, inválido e formato das mensagens
```
