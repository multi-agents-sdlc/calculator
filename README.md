# calculator

Esqueleto executável de aplicação de consola em Python 3.11+, com layout de
pacote em `src/`, ponto de entrada CLI, configuração por variáveis de ambiente,
logging base em `stderr` e testes.

## Requisitos

- Python 3.11 ou superior
- `pip` (incluído no virtualenv)

## Instalação

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -e ".[dev]"
```

Após a instalação, o comando de consola `app` fica disponível no `PATH` do
virtualenv.

## Execução

```bash
app --help                       # descrição e opções; termina com código 0
app --version                    # versão dos metadados do pacote; código 0
app --name equipa                # saudação em stdout; logs em stderr
python -m app --help             # equivalente, sem usar o script de consola
```

O resultado útil do comando é escrito em `stdout`; os registos de log vão para
`stderr`, pelo que `app > resultado.txt` não apanha logs.

Argumentos inválidos produzem uma mensagem de utilização em `stderr` e o código
de saída `2`:

```bash
app --opcao-desconhecida; echo "exit=$?"   # exit=2
```

## Configuração por variáveis de ambiente

| Variável        | Valores aceites                                                        | Omissão |
| --------------- | ---------------------------------------------------------------------- | ------- |
| `APP_LOG_LEVEL` | `CRITICAL`, `ERROR`, `WARNING`, `INFO`, `DEBUG` (insensível a maiúsculas) | `INFO`  |

```bash
APP_LOG_LEVEL=DEBUG app --name equipa   # emite linhas DEBUG em stderr
APP_LOG_LEVEL=invalido app             # aviso em stderr, nível efetivo INFO, código 0
```

Formato das linhas de log: `timestamp nível logger - mensagem`, por exemplo
`2024-01-01T10:00:00+0000 DEBUG app.cli - Execução concluída sem erros`.

Um valor inválido em `APP_LOG_LEVEL` nunca interrompe a execução: é registado um
aviso em `stderr` com o valor recebido e o nível efetivo passa a `INFO`.

## Testes

```bash
pip install -e ".[dev]"
pytest
```

Os testes correm sem acesso à rede e sem escrever fora de diretórios temporários.
Para executar apenas um ficheiro: `pytest tests/test_config.py`.

## Estrutura

```
pyproject.toml            # metadados, entry point `app = app.cli:main`, config do pytest
src/app/__init__.py       # versão lida dos metadados do pacote
src/app/__main__.py       # suporte a `python -m app`
src/app/cli.py            # parser de argumentos e arranque da aplicação
src/app/config.py         # leitura e validação de `APP_LOG_LEVEL`
src/app/logging_setup.py  # configure_logging(): stderr, formato e idempotência
tests/                    # testes de configuração, logging e CLI (em processo e subprocesso)
```
