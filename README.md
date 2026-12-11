# calculator

Calculadora de consola em Python.

## Operações (núcleo puro)

O módulo `calculadora.operacoes` expõe as quatro operações como funções puras,
sem `print`, sem `input` e sem formatação de output:

```python
from calculadora.operacoes import somar, subtrair, multiplicar, dividir

somar(7, 5)          # 12
subtrair(7, 5)       # 2
multiplicar(7, 5)    # 35
dividir(10, 4)       # 2.5 (divisão real)
```

`dividir(a, 0)` levanta `calculadora.operacoes.DivisaoPorZeroError`
(subclasse de `ArithmeticError`, distinta de `ZeroDivisionError`).

As mesmas funções e a exceção estão também disponíveis diretamente a partir do
pacote: `from calculadora import somar, DivisaoPorZeroError`.

## Testes

Não há dependências externas; a suite usa `unittest` da biblioteca padrão.

```bash
python -m unittest discover -s tests
```

O mesmo comando é executado pela CI (`.github/workflows/ci.yml`).
