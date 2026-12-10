# calculator

Calculadora de consola em Python (apenas biblioteca padrão, Python 3.10+).

## Utilização

```bash
python main.py
```

É apresentado um menu com as operações disponíveis e o programa aguarda input:

```
=== Calculadora de consola ===
1 - Adição
2 - Subtração
3 - Multiplicação
4 - Divisão
0 - Sair
```

Escolha a operação, introduza os dois operandos e o resultado é apresentado;
o menu volta a ser mostrado até escolher `0` (termina com código de saída `0`).

## Estrutura

```
main.py                     Ponto de entrada: menu, prompts e apresentação
calculator/operations.py    Operações aritméticas puras (add, subtract, multiply, divide)
calculator/validation.py    Validação do input textual (números e opções de menu)
calculator/errors.py        Exceções de domínio (ValidationError, DivisionByZeroError)
tests/                      Testes unitários (unittest)
```

A lógica em `calculator/` não conhece `input()`/`print()`, o que permite testá-la
sem interação e reutilizá-la noutro interface.

## Testes

```bash
python -m unittest discover -s tests -t .
```
