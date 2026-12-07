# calculator

Calculadora em Python com operações matemáticas básicas.

## Estrutura

```
src/calculator/
├── __init__.py      # API pública do pacote
├── errors.py        # erros de domínio (CalculatorError, InvalidOperandError)
├── numbers.py       # normalização/validação de operandos (int, float, texto)
└── operations.py    # operações aritméticas (add)
tests/
└── test_addition.py # testes da soma e da validação de operandos
```

## Uso

```python
from calculator import add

add(2, 3)          # 5
add(2, 0.5)        # 2.5
add("2", "0,5")    # 2.5
```

Operandos inválidos (vazios, `None`, booleanos, texto não numérico, `NaN`/`inf`)
resultam em `InvalidOperandError` — subclasse de `ValueError` — com uma mensagem
que identifica o campo em falta. A validação de input é feita exclusivamente em
`calculator.numbers`, para ser reutilizada pelas restantes operações.

## Testes

```bash
pip install -e ".[dev]"
pytest
```

## Operações disponíveis

| Operação      | Função              | Estado        |
| ------------- | ------------------- | ------------- |
| Adição        | `add(a, b)`         | implementado  |
| Subtração     | —                   | pendente      |
| Multiplicação | —                   | pendente      |
| Divisão       | —                   | pendente      |
| Raiz quadrada | —                   | pendente      |
