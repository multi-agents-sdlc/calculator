# calculator

Calculadora de consola em Python.

## Núcleo aritmético

O módulo `calculadora/operacoes.py` expõe quatro funções puras, sem qualquer
dependência de I/O:

```python
from calculadora import somar, subtrair, multiplicar, dividir

somar(2, 3)        # 5
subtrair(2, 3)     # -1
multiplicar(2.5, 4)  # 10.0
dividir(7, 2)      # 3.5
dividir(1, 0)      # ZeroDivisionError
```

Aceita operandos `int` e `float`; qualquer outro tipo levanta `TypeError`.
Importar o módulo não imprime nada nem executa cálculos.

## Testes

```bash
python -m unittest discover -s tests   # usado pelo CI
pytest                                 # equivalente
```
