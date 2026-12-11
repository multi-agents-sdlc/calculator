# calculator

Calculadora de consola em Python, sem dependências externas obrigatórias.

## Requisitos

- Python 3.10 ou superior (apenas biblioteca standard).

## Executar

```bash
python -m calculadora
```

Nesta fase inicial a aplicação arranca e imprime a mensagem e o prompt
provisórios. O loop interativo é entregue nas tarefas seguintes; a lógica
aritmética já está implementada em `calculadora.operacoes`.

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

## Contrato das operações

`calculadora.operacoes` define, para `a: Numero` e `b: Numero`
(`Numero = int | float`):

| Função | Resultado |
| --- | --- |
| `somar(a, b)` | `a + b` |
| `subtrair(a, b)` | `a - b` |
| `multiplicar(a, b)` | `a * b` |
| `dividir(a, b)` | `a / b` (divisão real; `DivisaoPorZeroError` se `b == 0`) |

## Estrutura

```
calculadora/
    __init__.py     # pacote e reexportação das operações
    __main__.py     # entrypoint de `python -m calculadora` (delega em cli.main)
    cli.py          # interação de consola (stdin/stdout/stderr, comandos de saída)
    operacoes.py    # operações puras: somar, subtrair, multiplicar, dividir
tests/
    test_cli.py       # arranque da aplicação e prompt inicial
    test_estrutura.py # estrutura do pacote e assinatura pública das operações
    test_operacoes.py # operações puras e casos de erro
```

## Testes

Não há dependências externas; a suite usa `unittest` da biblioteca padrão.

```bash
python -m unittest discover -s tests
```

O mesmo comando é executado pela CI (`.github/workflows/ci.yml`).
