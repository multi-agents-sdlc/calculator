# calculator

Esqueleto executável de aplicação de consola em Python (3.11+) com layout de
pacote em `src/`, ponto de entrada CLI, configuração por variáveis de ambiente,
logging para `stderr` e testes com `pytest`.

## Requisitos

- Python 3.11 ou superior
- `pip` disponível no virtualenv ativo

## Instalação

```bash
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
```

O comando de consola `app` fica disponível no `PATH` do virtualenv e o extra
`dev` instala o `pytest` usado pelos testes.

## Execução

```bash
app --help          # descrição e opções disponíveis (stdout, código de saída 0)
app --version       # versão declarada nos metadados do pacote (stdout, código 0)
app                 # arranca a aplicação com a configuração por omissão
python -m app --help  # equivalente, sem depender do script de consola
```

Opção desconhecida produz erro de utilização em `stderr` e código de saída `2`:

```bash
app --opcao-inexistente; echo $?   # 2
```

## Configuração

Toda a configuração é lida de variáveis de ambiente. Não existem ficheiros de
configuração.

| Variável        | Valores aceites                                                                    | Omissão |
| --------------- | ---------------------------------------------------------------------------------- | ------- |
| `APP_LOG_LEVEL` | nomes de nível de `logging` (`DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL`, ...) | `INFO`  |

O nome é interpretado sem distinção de maiúsculas/minúsculas. Um valor vazio é
tratado como "não definido".

```bash
APP_LOG_LEVEL=DEBUG app        # logs de nível DEBUG em stderr
APP_LOG_LEVEL=invalido app     # aviso em stderr + nível efetivo INFO, código 0
```

Um valor inválido nunca interrompe a execução: é registado um aviso que inclui o
valor recebido e o nível efetivo recai em `INFO`.

### Formato dos logs

Os logs são escritos exclusivamente em `stderr`, no formato:

```
2024-05-31T14:03:11 INFO app.cli app 0.1.0 ready.
```

Ou seja: timestamp, nível, nome do logger e mensagem. Como `stdout` fica livre,
pode ser redirecionado para ficheiro sem apanhar diagnóstico:

```bash
app > saida.txt        # saida.txt fica vazio; os logs continuam no terminal (stderr)
```

## Testes

```bash
python -m pytest
```

A suíte não acede à rede nem escreve fora de diretórios temporários (`pytest`
resolve o pacote via `pythonpath = ["src"]`; se o pacote estiver instalado com
`pip install -e .`, o mesmo comando também passa).

## Estrutura

```
pyproject.toml            # metadados, entry point `app` e configuração do pytest
src/app/__init__.py       # versão lida dos metadados do pacote
src/app/__main__.py       # suporte a `python -m app`
src/app/cli.py            # parsing de argumentos e arranque
src/app/config.py         # leitura de APP_LOG_LEVEL
src/app/logging_setup.py  # configure_logging(level) -> stderr, sem handlers duplicados
tests/                    # configuração, logging, CLI e metadados
```
