# calculator

Esqueleto inicial de uma aplicação de consola em Python, com estrutura de diretórios,
empacotamento (`pyproject.toml`), ponto de entrada CLI, logging e testes base — pronto a ser
estendido com funcionalidades de negócio.

Este documento é o guia de onboarding: seguindo apenas os passos abaixo, a aplicação fica
instalada, executável e testável num ambiente limpo.

## Pré-requisitos

- **Python 3.11 ou superior** (`python3 --version` deve reportar `3.11.x` ou mais recente).
- `pip` atualizado (incluído no Python) e acesso para criar ambientes virtuais (`venv`).
- `git`, para clonar o repositório.

> A versão mínima suportada é **Python 3.11**. Versões anteriores não são suportadas.

## Instalação

1. Clonar o repositório e entrar no diretório:

   ```bash
   git clone <URL_DO_REPOSITORIO> calculator
   cd calculator
   ```

2. Criar e ativar um ambiente virtual:

   ```bash
   python3 -m venv .venv
   source .venv/bin/activate      # Linux / macOS
   # .\.venv\Scripts\Activate.ps1 # Windows (PowerShell)
   ```

3. Instalar a aplicação em modo editável, com as dependências de desenvolvimento:

   ```bash
   python -m pip install --upgrade pip
   pip install -e ".[dev]"
   ```

Após este passo, o comando de consola `calculator` fica disponível no `PATH` do ambiente
virtual ativo.

## Execução

Com o ambiente virtual ativo:

```bash
# Sem argumentos: apresenta a ajuda e termina com código de saída 0
calculator

# Versão instalada
calculator --version

# Somar operandos inteiros (resultado em stdout)
calculator 2 3

# Verbosidade: mensagens de diagnóstico no logger (stderr), sem poluir stdout
calculator --verbose 2 3
```

Equivalente sem o script de consola:

```bash
python -m calculator --version
```

Comportamento relevante:

- Sem argumentos é impressa a descrição da aplicação e a lista de opções; código de saída `0`.
- Um argumento inválido (opção desconhecida ou operando não inteiro) produz uma mensagem de
  erro clara em **stderr**, sem *stack trace* não tratado, e código de saída diferente de `0`.
- Com `--verbose` (`-v`), as mensagens de diagnóstico são escritas no logger ao nível `DEBUG`
  e vão para **stderr**; a saída normal do programa permanece em **stdout**.

## Testes

```bash
pytest
```

## Lint e formatação

```bash
ruff check .
ruff format --check .
```

Para aplicar as correções de formatação automaticamente:

```bash
ruff format .
```

## Estrutura de diretórios

```text
.
├── pyproject.toml          # empacotamento, entry point, config de pytest e ruff
├── README.md               # este documento
├── src/
│   └── calculator/
│       ├── __init__.py     # versão do pacote
│       ├── __main__.py     # suporte a `python -m calculator`
│       └── cli.py          # parser de argumentos, logging e ponto de entrada
└── tests/
    └── test_cli.py         # testes do ponto de entrada e do parsing de argumentos
```
