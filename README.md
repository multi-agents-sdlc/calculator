# calculator

Calculadora de consola em Python 3.10+, sem dependências externas em runtime.

## Núcleo de operações

`calculadora.operacoes` expõe funções puras (sem I/O, sem `print`):

| Função | Contrato |
| --- | --- |
| `somar(a, b)` | soma de dois operandos numéricos → `float` |
| `subtrair(a, b)` | diferença `a - b` → `float` (pode ser negativa) |
| `multiplicar(a, b)` | produto de dois operandos → `float` |
| `dividir(a, b)` | quociente real (`/`, não `//`) → `float` |

Regras:

- Os operandos são `int` ou `float`; valores não numéricos levantam `TypeError`.
- O retorno é sempre `float`, com a representação nativa do Python (sem
  arredondamento implícito).
- `dividir(a, 0)` (incluindo `0.0` e `-0.0`) levanta
  `calculadora.erros.DivisaoPorZeroError`, uma subclasse de `Exception`
  definida no domínio — nunca propaga `ZeroDivisionError` nem devolve `inf`.

```python
from calculadora.erros import DivisaoPorZeroError
from calculadora.operacoes import dividir, somar

somar(2, 3)    # 5.0
dividir(7, 2)  # 3.5

try:
    dividir(7, 0)
except DivisaoPorZeroError:
    ...  # mensagem amigável na camada de consola (tarefa própria)
```
