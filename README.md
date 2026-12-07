# calculator

Calculadora com operações matemáticas básicas, implementada em Python.

## Requisitos

- Python 3.9+

## Estrutura

```
calculator/
  __init__.py      # API pública do pacote
  errors.py        # CalculatorError (entrada inválida) e DomainError (regra violada)
  operations.py    # operações matemáticas puras + validação de entrada
tests/
  test_square_root.py
```

## Uso — raiz quadrada

```python
from calculator import square_root

square_root(9)        # 3.0
square_root(2.25)     # 1.5
square_root("16")     # 4.0  (strings numéricas são aceites)
square_root(0)        # 0.0
```

### Erros

`square_root` valida a entrada e levanta exceções (ambas subtipos de `ValueError`):

| Entrada                                | Exceção           |
| -------------------------------------- | ----------------- |
| número negativo (`-1`)                 | `DomainError`     |
| vazio / `None` / `"   "`               | `CalculatorError` |
| não numérico (`"abc"`, `[4]`, `True`)  | `CalculatorError` |
| `NaN` / `inf`                          | `CalculatorError` |

```python
from calculator import DomainError, square_root

try:
    square_root(-4)
except DomainError as error:
    print(error)  # Não é possível calcular a raiz quadrada de um número negativo (-4).
```

## Testes

```bash
python -m unittest discover -s tests -v
# ou, com pytest instalado:
pytest
```
