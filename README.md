# calculator

Calculadora de consola em Python 3 que executa as quatro operações aritméticas
básicas: adição, subtração, multiplicação e divisão.

## Requisitos

- Python 3.10 ou superior.
- Sem dependências externas.

## Estrutura do projeto

```
main.py                     ponto de entrada executável
calculator/operations.py    operações aritméticas e regras de cálculo
calculator/console.py       contrato de interação da consola
tests/                      testes unitários (unittest)
```

## Executar

```console
$ python3 main.py
Primeiro operando: 7
Operador (+, -, *, /): /
Segundo operando: 2
Resultado: 3.5
```

## Contrato de interação da consola

1. A aplicação pede o **primeiro operando** (`Primeiro operando: `).
2. A aplicação pede o **operador** (`Operador (+, -, *, /): `).
3. A aplicação pede o **segundo operando** (`Segundo operando: `).
4. A aplicação apresenta `Resultado: <valor>` e termina.

Operadores suportados: `+` (adição), `-` (subtração), `*` (multiplicação) e
`/` (divisão, com parte decimal quando aplicável).

### Entradas inválidas

| Situação | Comportamento observável |
| --- | --- |
| Divisor zero | `Erro: divisão por zero não é permitida` em `stderr`, sem `traceback`. |
| Operador fora de `+ - * /` | `Erro: operador '<x>' não suportado; operadores suportados: +, -, *, /`. |
| Operando não numérico ou vazio | `Erro: <etiqueta>: entrada inválida '<valor>'; introduza um número.` |
| Entrada terminada antes de concluir | `Erro: entrada terminada antes de concluir a operação.` |

### Códigos de saída

| Código | Significado |
| --- | --- |
| `0` | Operação executada e resultado apresentado. |
| `1` | Entrada inválida; o resultado não é apresentado. |
| `130` | Operação cancelada pelo utilizador (`Ctrl+C`). |

## Testes

```console
$ python3 -m unittest discover -s tests
```
