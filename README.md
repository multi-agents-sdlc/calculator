# calculator

Esqueleto executável de uma aplicação de consola em Python 3.11+, com layout de
pacote (`src/`), ponto de entrada CLI, configuração de logging via ambiente e
testes com `pytest`.

O esqueleto não implementa lógica de negócio: o comando apenas valida os
argumentos, aplica a configuração de logging e termina com código de saída `0`.

## Pré-requisitos

- Python 3.11 ou superior (`python --version`)
- `pip` atualizado no interior do virtualenv
- `git` para clonar o repositório

## Instalação

```bash
git clone <url-do-repositorio> calculator
cd calculator

python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
python -m pip install --upgrade pip

# instalação do projeto + dependências de desenvolvimento (pytest, ruff)
pip install -e ".[dev]"
```

Se apenas precisar de executar a aplicação, sem as ferramentas de
desenvolvimento, use a instalação simples:

```bash
pip install -e .
```

A instalação em modo editável (`-e`) regista o comando de consola `calculator`
no `PATH` do virtualenv ativo e torna o pacote `app` importável.

## Execução

O comando de consola `calculator` e o módulo `python -m app` expõem a mesma
interface. As opções disponíveis são `--help` (descrição da aplicação e lista de
opções) e `--version` (versão declarada nos metadados do pacote).

```bash
$ calculator --help
usage: calculator [-h] [--version]

Esqueleto executável de aplicação de consola em Python.

options:
  -h, --help  show this help message and exit
  --version   Mostra a versão da aplicação e termina.
```

Imprimir a versão:

```bash
$ calculator --version
calculator 0.1.0
```

Arrancar a aplicação (sem outras opções):

```bash
$ calculator
$ python -m app
```

Uma opção desconhecida produz erro de utilização em stderr e código de saída
`2`:

```bash
$ calculator --opcao-inexistente
usage: calculator [-h] [--version]
calculator: error: unrecognized arguments: --opcao-inexistente
$ echo $?
2
```

O código de saída é `0` em caso de sucesso e `2` para erros de argumentos.

Equivalentes com o módulo:

```bash
python -m app --help
python -m app --version
```

## Configuração

A única configuração suportada é o nível de logging, definido pela variável de
ambiente `APP_LOG_LEVEL`.

| Variável        | Valores aceites                                                              | Predefinição |
| --------------- | ---------------------------------------------------------------------------- | ------------ |
| `APP_LOG_LEVEL` | `DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL` (sem distinção de maiúsculas) | `INFO`       |

Exemplo com log detalhado:

```bash
APP_LOG_LEVEL=DEBUG calculator
```

Os registos são escritos em **stderr** com timestamp, nível e nome do logger:

```
2024-01-01 12:00:00,000 INFO app.cli: Aplicação pronta (versão 0.1.0).
```

Se `APP_LOG_LEVEL` tiver um valor inválido, a aplicação regista um aviso e
continua a execução com o nível `INFO`:

```bash
$ APP_LOG_LEVEL=banana calculator
2024-01-01 12:00:00,000 WARNING app.config: Valor inválido em APP_LOG_LEVEL: 'banana'. A usar INFO.
2024-01-01 12:00:00,001 INFO app.cli: Aplicação pronta (versão 0.1.0).
```

## Testes

Com o virtualenv ativo e as dependências de desenvolvimento instaladas
(`pip install -e ".[dev]"`):

```bash
# suíte completa
pytest

# ou, de forma explícita
python -m pytest
```

Os testes não acedem à rede nem escrevem fora de diretórios temporários.

Lint e formatação:

```bash
# verificação de lint
ruff check .

# verificação de formatação (sem alterar ficheiros)
ruff format --check .

# aplicar formatação
ruff format .
```

## Estrutura do projeto

```text
.
├── pyproject.toml            # metadados, dependências, comando de consola, config de pytest/ruff
├── README.md
├── src/
│   └── app/
│       ├── __init__.py       # versão lida dos metadados da distribuição
│       ├── __main__.py       # ponto de entrada de `python -m app`
│       ├── cli.py            # parser de argumentos e função `main`
│       └── logging_config.py # configuração de logging via `APP_LOG_LEVEL`
└── tests/
    ├── test_cli.py           # `--help`, `--version` e erros de argumentos
    ├── test_logging.py       # resolução do nível e formato dos registos
    └── test_readme.py        # coerência entre README, pyproject e CLI
```
