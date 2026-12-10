# calculator

Calculadora aritmética de consola em Python.

## Requisitos

- Python 3.10 ou superior (ver `pyproject.toml`).

## Executar

A partir da raiz do projeto:

```bash
python -m calculadora
```

A aplicação pede, por esta ordem:

1. o primeiro operando;
2. o operador (`+`, `-`, `*`, `/`);
3. o segundo operando.

Nesta fase a aplicação apenas recolhe os três valores e termina com código de
saída `0`; o cálculo, a validação e o ciclo de repetição são tratados nas
tarefas seguintes.

Alternativa, com o pacote instalado (`pip install -e .`):

```bash
calculadora  # equivalente a python -m calculadora
```

## Testes

```bash
python -m unittest discover -s tests
```

## Estrutura

```text
calculadora/
├── __init__.py   # exports públicos do pacote
├── __main__.py   # entrada para `python -m calculadora`
├── app.py        # main()
└── entrada.py    # EntradaCalculo + ler_entrada()
tests/
├── test_app.py
├── test_cli.py
└── test_entrada.py
```
