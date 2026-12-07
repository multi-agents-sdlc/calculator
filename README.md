# calculator

Calculadora em Python para operações matemáticas básicas (adição, subtração,
multiplicação, divisão e raiz quadrada).

## Estado atual

- `calculator.operations.add(a, b)` — **adição** de dois números (`int` ou `float`).
- `calculator.validation.parse_number(value, field=...)` — converte entrada do
  utilizador (texto) em número, rejeitando entradas vazias, não numéricas e não
  finitas com `InvalidInputError`.

```python
from calculator import add, parse_number

add(2, 3)                      # 5
add(2.5, 0.5)                  # 3.0
add(parse_number(" 2 "), parse_number("1.5"))  # 3.5

parse_number("")               # InvalidInputError: O número não pode estar vazio.
parse_number("abc")            # InvalidInputError: O número tem de ser numérico; recebido 'abc'.
```

## Desenvolvimento

```bash
pip install -e ".[dev]"
pytest
```

## Convenções

- O domínio (`operations`) recebe apenas números já convertidos: `TypeError` para
  tipos inválidos e `ValueError` para valores não finitos.
- A validação de entradas externas vive na fronteira (`validation`) e devolve
  mensagens em português utilizáveis diretamente na interface.
