# calculator

Calculadora em Python com as operações matemáticas básicas. A divisão está
disponível através de:

- `calculator.operations.divide` — operação pura: devolve o quociente ou
  levanta um erro de domínio.
- `calculator.calculate` — fachada que valida input do utilizador (números
  inteiros, flutuantes ou texto) e devolve o resultado ou uma mensagem de erro.

## Utilização

```python
from calculator import calculate, divide

divide(10, 4)        # 2.5
divide(10, 0)        # DivisionByZeroError: Erro: não é possível dividir por zero.

calculate("10", "4")            # 2.5
calculate(10, 0)                # "Erro: não é possível dividir por zero."
calculate("", 2)                # "Erro: entrada vazia. Introduza um número."
calculate(10, "abc")            # "Erro: 'abc' não é um número válido."
```

## Erros de domínio

Todos derivam de `calculator.CalculationError` (`ValueError`):

| Erro | Quando ocorre |
| --- | --- |
| `InvalidNumberError` | Entrada vazia, booleana, de tipo inválido ou não numérica. |
| `DivisionByZeroError` | Divisor igual a zero. |
| `UnsupportedOperationError` | Operação pedida não implementada. |

## Testes

```bash
python -m unittest discover -s tests -v
```
