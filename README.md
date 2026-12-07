# calculator

Calculadora em Python com operações matemáticas básicas.

## Operações disponíveis

| Operação | Símbolo | Estado |
| --- | --- | --- |
| Raiz quadrada | `sqrt` | ✅ implementada |

## Uso

```python
from calculator import sqrt

sqrt(9)        # 3.0
sqrt(2.25)     # 1.5
sqrt("49")     # 7.0  (entrada textual numérica também é aceite)
```

### Erros

As operações expõem erros de domínio estáveis, reutilizáveis por
qualquer transporte (CLI, API):

```python
from calculator import InvalidInputError, MathDomainError

sqrt("")      # InvalidInputError: O número não pode estar vazio.
sqrt("abc")   # InvalidInputError: O número deve ser um número válido: recebido 'abc'.
sqrt(-4)      # MathDomainError: Não é possível calcular a raiz quadrada de um número negativo.
```

- `InvalidInputError` — entrada vazia, ausente, booleana, `NaN`/infinito ou não numérica.
- `MathDomainError` — operação indefinida para o domínio real (ex.: raiz de negativo).

## Estrutura

```
calculator/
├── __init__.py      # API pública do pacote
├── errors.py        # erros de domínio
├── parsing.py       # validação/normalização de números
└── operations.py    # regras de cálculo (sqrt)
tests/
└── test_sqrt.py     # testes unitários de sqrt
```

## Testes

```bash
python -m unittest discover -s tests -v
# ou
pytest -q
```
