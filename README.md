# calculator

Calculadora de linha de comandos em Python: adição, subtração, multiplicação e
divisão através de um menu, apenas com entrada e saída padrão (sem base de
dados, rede ou autenticação).

## Executar

Requer apenas Python 3.8 ou superior, sem dependências externas.

```console
$ python3 main.py
Escolha uma operação:
  1) Adição (+)
  2) Subtração (-)
  3) Multiplicação (*)
  4) Divisão (/)
  5) Sair
Opção: 1
Introduza o primeiro operando: 2
Introduza o segundo operando: 3
Resultado: 2 + 3 = 5
```

Aceita os símbolos `+`, `-`, `*` e `/` em vez do número do menu, decimais com
`.` ou `,` e operandos negativos. Entradas inválidas (texto não numérico,
opções desconhecidas, divisor zero) produzem uma mensagem de erro clara e a
aplicação volta ao menu sem terminar.

## Estrutura

| Módulo | Responsabilidade |
| --- | --- |
| `calculator/operations.py` | Domínio: operações suportadas, cálculo e formatação do resultado |
| `calculator/validation.py` | Validação dos operandos, do operador escolhido e da opção de saída |
| `calculator/cli.py` | Menu de consola; liga a validação ao domínio com I/O injetável |
| `calculator/errors.py` | Erros previstos, comunicáveis ao utilizador |

## Testes

```console
$ python3 -m unittest discover -s tests -t . -v
```

- `tests/test_validation.py` — operandos numéricos vs. não numéricos, operadores
  válidos (`+`, `-`, `*`, `/`) vs. opção inválida, reconhecimento da saída.
- `tests/test_operations.py` — resultados das quatro operações, divisão por zero
  e formatação do resultado.
- `tests/test_cli.py` — fluxo do menu: apresentação das opções, resultado
  correto e regresso ao menu, erros sem terminar a aplicação e saída limpa.
