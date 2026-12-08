# calculator

Aplicação de consola em Python. Este repositório contém o esqueleto inicial:
estrutura de diretórios, empacotamento, ponto de entrada CLI com `argparse`,
*logging* e testes base — pronto para receber lógica de negócio.

## Pré-requisitos

- Python 3.11 ou superior
- `pip` atualizado (idealmente dentro de um ambiente virtual)
- (opcional) `ruff` para lint/format, instalado com o extra `dev`

## Instalação

```bash
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
python -m pip install --upgrade pip
python -m pip install -e ".[dev]"
```

A instalação em modo editável (`-e`) cria o comando de consola `calculator` no
`PATH` do ambiente virtual ativo.

## Estrutura do projeto

```
pyproject.toml              # empacotamento, entry point, configuração de testes e lint
src/calculator/__init__.py  # versão pública do pacote
src/calculator/__main__.py  # main(argv) + parsing de argumentos + logging
tests/                      # testes base (unitários e de integração)
```

## Execução

```bash
calculator              # imprime a ajuda e termina com código 0
calculator --help       # ajuda detalhada
calculator --version    # imprime "calculator 0.1.0"
calculator -v           # diagnóstico em nível INFO (escrito em stderr)
calculator -vv          # diagnóstico em nível DEBUG (escrito em stderr)
python -m calculator    # equivalente ao comando de consola
```

### Contrato de argumentos

| Opção | Efeito | Código de saída |
| --- | --- | --- |
| *(sem argumentos)* | imprime a ajuda em `stdout` | `0` |
| `-h`, `--help` | imprime a ajuda em `stdout` | `0` |
| `--version` | imprime a versão em `stdout` | `0` |
| `-v`, `--verbose` | aumenta a verbosidade (`-v` = INFO, `-vv` = DEBUG) | `0` |
| `-q`, `--quiet` | reduz o diagnóstico ao mínimo (sobrepõe-se a `-v`) | `0` |
| argumento inválido | mensagem de erro em `stderr`, sem *stack trace* | `2` |

As mensagens de diagnóstico (`logging`) são escritas exclusivamente em `stderr`,
através do logger `calculator`, e nunca se misturam com a saída normal do programa.

O ponto de entrada é a função `calculator.__main__:main`, que devolve o código de
saída em vez de terminar o processo — o que a torna testável diretamente.

## Testes

```bash
pytest
```

Os testes base cobrem o carregamento do ponto de entrada, o parsing de argumentos
(`--help`, `--version`, argumento inválido), a configuração de *logging* por
verbosidade e a execução de `python -m calculator`.

## Lint e formatação

```bash
ruff check .
ruff format --check .
```

## Notas para desenvolvimento

- Não adicionar lógica de negócio em `__main__.py`: criar um módulo próprio e
  chamá-lo a partir de `main()`.
- Manter `argv: list[str] | None = None` como assinatura de `main` para permitir
  testes determinísticos sem manipular `sys.argv`.
