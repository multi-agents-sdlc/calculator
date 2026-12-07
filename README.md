# calculator

Calculadora com operações matemáticas básicas (adição, subtração,
multiplicação, divisão e raiz quadrada).

Estado atual: operação de **adição** implementada (`calculator.add`).

## Estrutura

```
src/calculator/
├── __init__.py     # API pública do pacote
├── errors.py       # CalculatorError, InvalidOperandError
└── operations.py   # add(left, right)
tests/
└── test_add.py     # unittest: inteiros, flutuantes, mistos, entradas inválidas
```

## Uso

```python
from calculator import add

add(2, 3)      # 5    -> int
add(1, 2.5)    # 3.5  -> float
```

`add` preserva o tipo: `int` com `int` devolve `int`; qualquer `float`
envolvido devolve `float`.

### Entradas inválidas

Operandos que não sejam `int` nem `float` (incluindo `bool`, `None`, texto
e coleções) levantam `calculator.InvalidOperandError`, que herda de
`CalculatorError` e de `TypeError` e identifica o operando e o valor:

```python
from calculator import add, InvalidOperandError

try:
    add(1, "abc")
except InvalidOperandError as erro:
    print(erro)  # Operando 'right' deve ser um número (int ou float), ...
```

A conversão de texto introduzido pelo utilizador (entradas vazias ou não
numéricas) pertence à camada de interface, não a `operations`. Cada operação
seguinte (`subtract`, `multiply`, `divide`, `square_root`) deve reutilizar a
mesma validação de operandos.

## Testes

```bash
pip install -e ".[dev]"
pytest                       # ou:
PYTHONPATH=src python -m unittest discover -s tests -v
```
