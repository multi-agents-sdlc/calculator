# calculator

Calculadora de consola em Python 3.

## Requisitos

- Python 3.10 ou superior (apenas biblioteca padrão).
- Sem dependências externas obrigatórias e sem interface gráfica.

## Documentação

- [Contrato da interface de consola](docs/contrato-interface-console.md) — menu de
  operações, formato de entrada dos operandos, formato de saída do resultado e
  mensagens de erro padronizadas.

## Operações aritméticas puras

O módulo `calc/operations.py` expõe as operações do domínio, sem I/O e
independentes da CLI:

```python
from calc.operations import add, subtract, multiply, divide, DivisionByZeroError

add(2, 3)        # 5
subtract(7, 10)  # -3
multiply(4, 2.5) # 10.0
divide(9, 3)     # 3.0

divide(5, 0)     # levanta DivisionByZeroError
```

`divide` levanta `DivisionByZeroError` (subclasse de `ZeroDivisionError`)
quando o divisor é zero. Os operandos têm de ser `int` ou `float`; caso
contrário é levantado `TypeError`.

## Testes

```bash
python -m unittest discover -s tests
```
