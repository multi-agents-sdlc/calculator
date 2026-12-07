# calculator

Calculadora com operações matemáticas básicas (adição, subtração, multiplicação,
divisão e raiz quadrada).

## Estrutura

```
calculator/
  __init__.py      # API pública do pacote
  errors.py        # erros de domínio e mensagens
  operations.py    # operações aritméticas (regras de negócio)
tests/
  test_divide.py   # testes unitários da divisão
```

As regras de negócio vivem em `calculator/operations.py` e não dependem de CLI
nem de HTTP, pelo que podem ser reutilizadas por qualquer transporte.

## Divisão

```python
from calculator import divide, safe_divide

divide(10, 2)        # 5.0
divide(7, 2)         # 3.5
divide("10", "4")    # 2.5 (strings numéricas são aceites)

safe_divide(5, 0)    # "Erro: não é possível dividir por zero."
```

- `divide(dividendo, divisor)` devolve o quociente como `float` e levanta
  `InvalidInputError` (entrada vazia, não numérica, `NaN`/infinito, `bool` ou
  `None`) ou `DivisionByZeroError` (divisor `0`).
- `safe_divide(dividendo, divisor)` devolve o quociente ou a mensagem de erro,
  sem propagar exceções de domínio — adequada à camada de apresentação.
- Erros expõem sempre o atributo `message` com texto seguro para o utilizador.

## Testes

```bash
python -m unittest discover -s tests -t .
```
