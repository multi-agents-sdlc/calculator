# calculator

Calculadora aritmética de consola em Python 3 (adição, subtração,
multiplicação e divisão). Usa exclusivamente a biblioteca padrão — não são
necessárias dependências externas nem `requirements.txt`.

## Requisitos

- Python 3.8 ou superior.

## Invocação

```console
python3 main.py
```

O programa apresenta uma mensagem inicial e fica disponível para receber
expressões no terminal.

## Estrutura do projeto

```
main.py                 ponto de entrada (apenas arranca a CLI)
calculator/
├── __init__.py
├── cli.py              ciclo interativo e apresentação de resultados
├── operations.py       operações aritméticas suportadas
└── parser.py           interpretação da expressão introduzida
tests/                  testes da biblioteca padrão (unittest)
```

## Testes

```console
python3 -m unittest discover -s tests
```

## Estado atual

Esta fase entrega a estrutura do projeto e o ponto de entrada: `python3 main.py`
arranca a CLI e imprime a mensagem inicial. O parsing de expressões, as
operações aritméticas e o ciclo interativo completo são implementados nas
tarefas seguintes.
