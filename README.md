# Calculator

Calculadora em Python 3.10+ com as operações **adição, subtração, multiplicação,
divisão e raiz quadrada**, disponível em modo interativo e em modo *one-shot*.

Sem dependências de runtime — apenas a biblioteca padrão.

## Utilização

```bash
# modo interativo
python -m calculator

# one-shot: operação como primeiro argumento
python -m calculator add 2 3          # 5
python -m calculator subtract 10 4    # 6
python -m calculator multiply 6 7     # 42
python -m calculator divide 7 2       # 3.5
python -m calculator square_root 9    # 3

# ou com a flag --operation
python -m calculator --operation sqrt 16   # 4

# listar as operações disponíveis
python -m calculator --list-operations
```

Modo interativo:

```
$ python -m calculator
Calculadora — escreve 'help' para ver as operações.
calc> add 2 3
5
calc> divide 1 0
error [division_by_zero]: cannot divide by zero
calc> quit
```

### Aliases aceites

| Operação      | Nomes                                                       |
| ------------- | ----------------------------------------------------------- |
| `add`         | `+`, `soma`, `somar`, `sum`                                  |
| `subtract`    | `-`, `sub`, `subtracao`, `subtrair`                          |
| `multiply`    | `*`, `x`, `mul`, `multiplicacao`, `multiplicar`              |
| `divide`      | `/`, `div`, `divisao`, `dividir`                             |
| `square_root` | `sqrt`, `raiz`, `raiz_quadrada`                              |

Números aceitam `.` ou `,` como separador decimal (`2.5` e `2,5`), e notação
científica (`1e3`).

### Códigos de saída

| Código | Significado                                             |
| ------ | ------------------------------------------------------- |
| `0`    | Sucesso (ou fim normal do modo interativo)               |
| `2`    | Operação desconhecida, operandos inválidos ou erro matemático |

## Erros tratados

Cada erro do domínio tem um `code` estável, reutilizável por qualquer transporte:

| Erro                     | `code`                 | Quando acontece                            |
| ------------------------ | ---------------------- | ------------------------------------------ |
| `DivisionByZeroError`    | `division_by_zero`     | divisor `0`, `0.0` ou `-0.0`                |
| `NegativeSquareRootError`| `negative_square_root` | raiz quadrada de número negativo            |
| `InvalidOperandError`    | `invalid_operand`      | operando ausente, não numérico ou não finito|
| `UnknownOperationError`  | `unknown_operation`    | operação pedida não existe                 |
| `ResultNotFiniteError`   | `result_not_finite`    | resultado transbordou (`inf`)              |

## Arquitetura

```
calculator/
  operations.py   # domínio: funções puras (add, subtract, multiply, divide, square_root)
  calculator.py   # aplicação: catálogo de operações + caso de uso evaluate/resolve
  errors.py       # erros de domínio com códigos estáveis
  cli.py          # transporte: argparse, parsing de números, formatação, REPL
  __main__.py     # python -m calculator
tests/
  test_operations.py   # regras aritméticas e validações
  test_calculator.py   # catálogo, aliases e aridade
  test_cli.py          # parsing, formatação, main() e REPL
```

O domínio não conhece `argparse`, `stdin` ou `stdout`; o CLI não faz aritmética.
Adicionar uma operação significa acrescentar uma entrada em `SPECS` (e a função
pura correspondente em `operations.py`).

## Desenvolvimento

```bash
python -m pip install -e ".[dev]"
python -m pytest           # suite de testes
python -m mypy             # typecheck (strict)
```
