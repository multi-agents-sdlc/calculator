# calculator

Aplicação de consola em Python que expõe operações aritméticas simples na linha
de comandos. Serve de esqueleto inicial: empacotamento standard (PEP 621),
ponto de entrada de consola, logging configurável e testes base.

## Pré-requisitos

- Python 3.11 ou superior (`python --version`)
- `pip` atualizado dentro de um ambiente virtual (`python -m venv .venv`)
- Opcional, para gerar artefactos: `build` (incluído no extra `dev`)

## Instalação

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install --upgrade pip
pip install -e ".[dev]"
```

A instalação em modo editável regista o comando de consola `calculator` no
`PATH` do ambiente virtual.

## Utilização

```bash
calculator                      # mostra a ajuda (código de saída 0)
calculator --version            # versão do pacote
calculator add 2 3              # 5.0
calculator subtract 2 3         # -1.0
calculator multiply 2 3         # 6.0
calculator divide 6 3           # 2.0
calculator -vv add 1 2          # 3.0 em stdout, diagnósticos em stderr
```

Equivalente sem script de consola:

```bash
python -m calculator add 2 3
```

### Verbosidade e logging

- `-v` → nível `INFO`; `-vv` → nível `DEBUG`; sem opção → `WARNING`.
- Os diagnósticos vão para o logger `calculator` e são escritos em **stderr**,
  pelo que nunca se misturam com a saída normal do programa (stdout).

### Códigos de saída

| Código | Significado                                          |
| ------ | ---------------------------------------------------- |
| 0      | Sucesso (inclui a ajuda quando não há argumentos)     |
| 1      | Erro de domínio (ex.: divisão por zero)               |
| 2      | Argumentos inválidos (mensagem clara em stderr)       |

## Testes

```bash
pytest
```

Cobrem o carregamento do ponto de entrada, os metadados do pacote, o parsing de
argumentos, os códigos de saída e a separação entre stdout e logging.

## Lint e formatação

```bash
ruff check .
ruff format --check .
```

## Build de artefactos

```bash
python -m build
```

Gera `dist/calculator-0.1.0-py3-none-any.whl` e o `sdist` correspondente.

## Estrutura

```
src/calculator/
├── __init__.py          # versão do pacote
├── __main__.py          # ponto de entrada (script de consola e python -m)
├── cli.py               # argparse, códigos de saída e orquestração
├── core.py              # regras de domínio (aritmética)
└── logging_config.py    # configuração de logging por verbosidade
tests/                   # pytest: CLI, entry point e metadados
```
