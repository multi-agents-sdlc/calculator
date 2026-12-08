# calculator

Esqueleto executável de uma aplicação de consola em Python (layout `src/`),
com ponto de entrada CLI, configuração de logging base, testes e documentação.

A única interface da aplicação é a linha de comandos: nesta fase existe apenas
o esqueleto (`--help` / `--version`), sem lógica de domínio.

## Requisitos

- Python 3.11 ou superior
- `pip` (incluído no virtualenv)

## Instalação

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -e .                   # instala o pacote e o comando de consola `app`
pip install -e ".[dev]"            # inclui as ferramentas de desenvolvimento (pytest)
```

Após a instalação, o comando `app` fica disponível no `PATH` do virtualenv.

Verificar a instalação:

```bash
app --version
python -c "import app; print(app.__name__)"
```

## Utilização

```bash
app --help             # descrição da aplicação e lista de opções (código de saída 0)
app --version          # versão declarada nos metadados do pacote (código de saída 0)
python -m app --help   # equivalente a `app --help`
python -m app --version
```

A versão mostrada por `--version` é lida dos metadados da distribuição
instalada (`importlib.metadata`), pelo que não existe nenhuma cópia da string de
versão no código: a fonte única de verdade é o campo `version` do
`pyproject.toml`.

### Códigos de saída

| Código | Significado                                                |
| ------ | ---------------------------------------------------------- |
| `0`    | Sucesso (inclui `--help` e `--version`)                    |
| `2`    | Erro de argumentos (opção desconhecida, valor em falta)     |

Os erros de utilização são escritos em `stderr` e incluem a linha `usage:`.

### Logging

O nível de logging é controlado pela variável de ambiente `APP_LOG_LEVEL`
(ou pela opção `--log-level`, que tem precedência):

```bash
APP_LOG_LEVEL=DEBUG app
app --log-level=DEBUG
```

- Valores aceites: nomes do módulo `logging` (`DEBUG`, `INFO`, `WARNING`,
  `ERROR`, `CRITICAL`, e ainda `WARN`/`FATAL`) sem distinção de
  maiúsculas/minúsculas, ou um número entre `0` e `50`.
- As mensagens são escritas em `stderr` com timestamp, nível e nome do logger:

  ```text
  2024-05-01 10:20:30,123 [DEBUG] app.cli: CLI executada (prog=app, nível efetivo=DEBUG).
  ```

- Um valor inválido **não** interrompe a execução: é registado um aviso e o
  nível efetivo recai em `INFO`.

  ```text
  2024-05-01 10:20:30,123 [WARNING] app: Valor inválido em APP_LOG_LEVEL ('LOUD'); a usar INFO.
  ```

## Testes

```bash
pip install -e ".[dev]"
pytest
```

Os testes não acedem à rede nem escrevem fora de diretórios temporários.

Para executar os testes sem instalar o pacote (a configuração do `pytest` já
adiciona `src/` ao `sys.path`):

```bash
pytest tests/test_cli.py -q
```

Os testes que comparam `--version` com os metadados do pacote e os que exercitam
o comando de consola `app` são ignorados (`skip`) quando a distribuição não está
instalada no ambiente.

## Estrutura do repositório

```text
.
├── pyproject.toml          # metadados, dependências, [project.scripts] e config do pytest
├── README.md
├── src
│   └── app
│       ├── __init__.py
│       ├── __main__.py     # `python -m app` delega em app.cli:main
│       ├── cli.py          # ponto de entrada: main(argv) -> int
│       └── logging_config.py
└── tests
    ├── conftest.py
    ├── test_cli.py
    └── test_logging_config.py
```

## Contrato do ponto de entrada

```python
from app.cli import main

main(["--version"])  # devolve 0, imprime a versão em stdout
main(["--help"])     # devolve 0, imprime a ajuda em stdout
main(["--nope"])     # devolve 2, imprime a utilização em stderr
```

`main()` devolve sempre um `int` e nunca chama `sys.exit`; quem propaga o código
de saída é o wrapper gerado pelo `pyproject.toml` (`[project.scripts]`) e o
`src/app/__main__.py`.
