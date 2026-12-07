# calculator

Calculadora simples em Python com operações matemáticas básicas.

## Operações disponíveis

| Operação         | Função                          |
| ---------------- | ------------------------------- |
| Raiz quadrada    | `calculator.square_root(valor)` |

## Uso

```python
from calculator import square_root

square_root(9)        # 3.0
square_root(2.25)     # 1.5
square_root("16")     # 4.0
```

### Regras de entrada

- Aceita inteiros, flutuantes e texto numérico (`"9"`, `" 2.25 "`).
- Entrada vazia (`None`, `""`, `"   "`) levanta `InvalidInputError`
  com a mensagem `Entrada vazia: introduza um número.`
- Entrada não numérica (`"abc"`, booleanos, listas) levanta `InvalidInputError`.
- Números não finitos (`NaN`, `inf`) levantam `InvalidInputError`.
- Número negativo levanta `DomainError`
  (`Não é possível calcular a raiz quadrada de um número negativo.`).

## Testes

```bash
python -m pytest
```

Configuração do pytest (incluindo `pythonpath`) em `pyproject.toml`.
