# calculator

Calculadora com operações matemáticas básicas em Python.

## Operações disponíveis

| Operação       | Função                          |
| -------------- | ------------------------------- |
| Multiplicação  | `calculadora.multiplicar(a, b)` |

## Utilização

```python
from calculadora import multiplicar

multiplicar(3, 4)        # 12
multiplicar("2.5", 4)    # 10.0
multiplicar("abc", 4)    # ValueError: Entrada inválida: o primeiro número = 'abc' não é numérico.
```

Os operandos podem ser `int`, `float` ou texto numérico (útil quando a entrada
vem do terminal ou de um formulário). Entradas vazias, não numéricas, `bool`
ou valores não finitos (`NaN`, `inf`) produzem `ValueError` com uma mensagem
em português pronta a apresentar ao utilizador.

## Testes

```bash
pip install -e ".[dev]"
pytest
```
