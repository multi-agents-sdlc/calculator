# calculator

Calculadora com operações matemáticas básicas em Python.

## Estado atual

| Operação       | Função                     | Estado         |
| -------------- | -------------------------- | -------------- |
| Multiplicação  | `calculator.multiply(a, b)`| ✅ implementada |

As restantes operações (adição, subtração, divisão, raiz quadrada) são
adicionadas pelas tasks irmãs da story #38.

## Estrutura

```
calculator/
  __init__.py      # API pública do pacote
  errors.py        # erros de domínio (CalculatorError / InvalidNumberError)
  validation.py    # normalização de input do utilizador (to_number)
  operations.py    # operações aritméticas (multiply)
tests/
  test_multiply.py # testes da multiplicação
```

## Utilização

```python
from calculator import multiply

multiply(6, 7)        # 42   -> int mantém precisão exata
multiply("2.5", 4)    # 10.0 -> strings numéricas são aceites
multiply(-3, -5)      # 15
```

A função aceita inteiros, floats e strings numéricas (com espaços à volta),
devolvendo `int` quando ambos os operandos são inteiros.

### Erros

Todo o input externo é validado antes da aritmética. Entradas vazias, não
numéricas, booleanos ou valores não finitos levantam `InvalidNumberError`
(subclasse de `ValueError`) com uma mensagem legível e o campo inválido:

```python
from calculator import InvalidNumberError, multiply

try:
    multiply("abc", 2)
except InvalidNumberError as error:
    print(error)
    # Invalid number for 'right operand': 'abc'.
    # Provide an integer or a floating point number.
```

## Testes

```bash
python -m pytest tests -q
```
