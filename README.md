# calculator

Calculadora de consola em Python 3.10+, sem dependências externas.

## Estrutura

```
calculadora/
    __init__.py      # API pública do pacote
    operacoes.py     # operações aritméticas puras + dispatch de operadores
    __main__.py      # ponto de entrada (python -m calculadora)
tests/
    test_operacoes.py
```

## Módulo de operações

A lógica de cálculo está isolada em `calculadora.operacoes`: funções puras que
recebem dois operandos numéricos (`int` ou `float`) e devolvem o resultado, sem
`print`, `input` nem acesso a `sys.stdin`/`sys.stdout`.

```python
from calculadora.operacoes import dividir, multiplicar, obter_operacao, somar, subtrair

somar(7, 5)              # 12
subtrair(7, 5)           # 2
multiplicar(7, 5)        # 35
dividir(7, 5)            # 1.4
obter_operacao("*")      # multiplicar
obter_operacao("%")      # ValueError: operador desconhecido
```

O dispatch `OPERACOES` mapeia `+`, `-`, `*` e `/` nas funções correspondentes.
A divisão por zero propaga `ZeroDivisionError`; a mensagem apresentada ao
utilizador é responsabilidade da camada de consola.

`formatar_resultado(valor)` converte o resultado em texto sem sufixo `.0`
quando o valor não tem parte fracionária (`35` e não `35.0`).

O ciclo REPL e o parsing de expressões são implementados numa task seguinte;
por agora `python -m calculadora` arranca e termina com código de saída `0`.

## Testes

```bash
python -m unittest discover -s tests
```
