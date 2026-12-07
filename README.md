# app — esqueleto de aplicação de consola em Python

Esqueleto executável de uma aplicação de consola em Python 3.11+, com layout de
pacote `src/`, ponto de entrada CLI, configuração de logging por ambiente e
testes. **Não inclui lógica de negócio nem dependências externas**: serve de base
reproduzível para o desenvolvimento de funcionalidades.

## Requisitos

- Python 3.11 ou superior (`python --version`)
- `pip` disponível no ambiente virtual (`python -m pip --version`)

## Instalação

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
python -m pip install --upgrade pip
python -m pip install -e .
```

Após a instalação, o comando de consola `app` fica disponível no `PATH` do
ambiente virtual.

Verificação do pacote instalado (imprime uma versão em formato semver):

```bash
python -c "import app; print(app.__version__)"
```

## Execução

```bash
app --help          # comando de consola instalado
python -m app --help # equivalente, executa o módulo
```

Mostrar a versão declarada nos metadados da distribuição:

```bash
app --version
python -m app --version
```

Passar uma opção desconhecida produz erro de utilização em `stderr` e código de
saída `2`:

```bash
app --opcao-inexistente; echo $?   # -> 2
```

## Logging

O nível de log é controlado pela variável de ambiente `APP_LOG_LEVEL` (nomes
`logging` padrão ou valor numérico). As mensagens são escritas em `stderr` com
timestamp, nível e nome do logger.

```bash
APP_LOG_LEVEL=DEBUG python -m app
```

- Valor ausente ou vazio: nível `INFO`.
- Valor inválido (ex.: `LOUD`): é registado um `WARNING` e o nível efectivo recai
  em `INFO`, sem interromper a execução.

## Testes

A suíte usa apenas `unittest` (biblioteca padrão), não acede à rede e não escreve
fora de diretórios temporários:

```bash
python -m unittest discover -v
```

Se preferires `pytest`, está configurado em `pyproject.toml` (`testpaths =
["tests"]`) e descobre os mesmos testes: `python -m pytest`.

## Estrutura do repositório

```
.
├── pyproject.toml          # metadados, entry point `app`, layout src/
├── README.md               # este ficheiro
├── .gitignore              # virtualenv, __pycache__, artefactos de build, segredos
├── src/
│   └── app/
│       ├── __init__.py     # expõe __version__ (metadados da distribuição)
│       ├── __main__.py     # permite `python -m app`
│       ├── cli.py          # parser de argumentos e `main()`
│       └── logging_config.py  # logging guiado por APP_LOG_LEVEL
└── tests/
    ├── test_cli.py
    ├── test_logging_config.py
    └── test_packaging.py
```

## Segurança

- Nenhum segredo ou credencial é versionado: `.env`, chaves privadas e ficheiros
  de credenciais estão no `.gitignore`.
- A configuração pessoal de ambiente deve viver num ficheiro local (não
  versionado) ou em variáveis de ambiente.
