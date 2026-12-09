# calculator

Calculadora de consola em Python, com o motor de cálculo isolado da interface.

## Estrutura

```
calculator/
  engine.py   # camada de cálculo pura (add, subtract, multiply, divide, calculate)
  cli.py      # menu de consola reutilizável (CalculatorApp)
  __main__.py # python -m calculator
main.py       # atalho: python main.py
tests/
  test_engine.py  # testes unitários do motor (sem I/O)
  test_cli.py     # testes do ciclo de menu com I/O simulado
```

## Requisitos

Apenas Python 3.9+ e a biblioteca padrão. Sem base de dados, rede,
autenticação ou dependências externas.

## Utilização

```bash
python main.py
# ou
python -m calculator
```

Menu apresentado:

```
=== Calculadora ===
Selecione uma operação:
  1 - Adição
  2 - Subtração
  3 - Multiplicação
  4 - Divisão
  0 - Sair
```

Após cada operação o menu volta a ser apresentado. A opção `0` termina a
aplicação sem erro.

## Motor de cálculo

```python
from calculator import add, subtract, multiply, divide, calculate, Operation

add(2, 3)                       # Decimal('5')
subtract(10, 4)                 # Decimal('6')
multiply(6, 7)                  # Decimal('42')
divide(10, 4)                   # Decimal('2.5')
calculate(Operation.DIVIDE, 6, 3)  # Decimal('2')
```

Comportamento de erro (controlado, sem resultado inválido):

- `divide(x, 0)` levanta `DivisionByZeroError` (subclasse de `CalculationError`).
- Operandos não numéricos ou não finitos (`nan`, `inf`) levantam
  `InvalidOperandError`.
- Operações desconhecidas no dispatcher levantam `UnknownOperationError`.

Os operandos são normalizados para `Decimal`, pelo que `add(0.1, 0.2)` devolve
`Decimal('0.3')` — sem artefactos de vírgula flutuante. `parse_operand`
aceita `12`, `3.5`, `-7` e `3,5` (vírgula como separador decimal).

## Testes

```bash
python -m unittest discover -s tests -v
```
