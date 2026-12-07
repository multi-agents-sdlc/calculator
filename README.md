# calculator

Calculadora simples com operações matemáticas básicas.

## Operações disponíveis

| Operação  | Função                  | Estado         |
| --------- | ----------------------- | -------------- |
| Subtração | `calculator.subtrair`   | Implementada   |

## Utilização

```python
from calculator import subtrair

subtrair(10, 3)      # 7
subtrair(5.5, 2.25)  # 3.25
subtrair(10, 0.5)    # 9.5
```

`subtrair(minuendo, subtraendo)` aceita números inteiros (`int`) e decimais
(`float`), incluindo entradas mistas e negativas, e devolve a diferença
`minuendo - subtraendo`.

### Entradas inválidas

Entradas vazias, não numéricas, booleanas ou não finitas (`NaN`/`inf`) são
rejeitadas com `ValueError` e uma mensagem de erro que identifica o campo:

```python
subtrair(None, 1)
# ValueError: Entrada vazia: informe um número inteiro ou decimal. (campo: minuendo)

subtrair(1, "abc")
# ValueError: Entrada inválida: 'abc' não é um número. ... (campo: subtraendo)
```

## Testes

```bash
pip install -e ".[dev]"
pytest
```
