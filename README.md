# Calculadora de consola

Aplicação de linha de comandos, em Python, que permite executar adição, subtração,
multiplicação e divisão através de um menu interativo.

O programa funciona apenas com a **entrada e saída padrão da consola**: não usa base de
dados, rede ou autenticação, e não tem dependências externas.

## Pré-requisitos

| Requisito | Detalhe |
| --- | --- |
| Python | 3.8 ou superior (`python3 --version`) |
| Dependências | Nenhuma — só a biblioteca padrão |
| Base de dados / rede / autenticação | Não aplicável |
| Sistema operativo | Qualquer um com Python 3 instalado (Linux, macOS, Windows) |

Se `python3 --version` não estiver disponível, confirme a instalação em
<https://www.python.org/downloads/>.

## Como executar

A partir da raiz do repositório:

```bash
python3 calculator.py
```

Em sistemas onde o interpretador se chama `python`:

```bash
python calculator.py
```

Para encerrar, escolha a opção `5 - Sair` (ou pressione `Ctrl+C`).

## Menu

Ao iniciar, a aplicação apresenta o menu e volta a mostrá-lo após cada operação:

```
Calculadora de consola
======================

Escolha uma operação:
  1 - Adição (+)
  2 - Subtração (-)
  3 - Multiplicação (x)
  4 - Divisão (/)
  5 - Sair
Opção:
```

Cada operação pede dois operandos e apresenta o resultado antes de regressar ao menu.

> Os operandos aceitam inteiros, decimais e negativos (`12`, `3.5`, `-7`). A vírgula é
> também aceite como separador decimal (`3,5`); não use separador de milhares.

## Exemplos de utilização

Nos exemplos seguintes o menu reapresentado após cada operação é omitido por brevidade.

### Adição — opção `1`

```
Opção: 1
Primeiro operando: 12
Segundo operando: 8.5
Resultado: 12 + 8.5 = 20.5
```

### Subtração — opção `2`

```
Opção: 2
Primeiro operando: 15
Segundo operando: 22
Resultado: 15 - 22 = -7
```

### Multiplicação — opção `3`

```
Opção: 3
Primeiro operando: 6
Segundo operando: 7
Resultado: 6 x 7 = 42
```

### Divisão — opção `4`

```
Opção: 4
Primeiro operando: 9
Segundo operando: 3
Resultado: 9 / 3 = 3
```

Resultados decimais são apresentados com o separador `.`:

```
Opção: 4
Primeiro operando: 7
Segundo operando: 2
Resultado: 7 / 2 = 3.5
```

### Saída — opção `5`

```
Opção: 5
A encerrar a calculadora. Até à próxima!
```

A aplicação termina com código de saída `0` e não executa operações pendentes.

## Erros tratados

| Situação | Comportamento |
| --- | --- |
| Divisão por zero | Mensagem de erro clara, sem resultado inválido; a aplicação permanece ativa |
| Operando não numérico | A entrada é rejeitada e o mesmo operando é pedido outra vez |
| Opção de menu inválida | É informado que a opção é inválida e o menu é reapresentado |

### Divisão por zero

```
Opção: 4
Primeiro operando: 8
Segundo operando: 0
Erro: não é possível dividir por zero. Escolha outro divisor e tente novamente.
```

### Operando não numérico

```
Opção: 1
Primeiro operando: doze
Entrada inválida: 'doze' não é um número. Use, por exemplo, 12, 3.5 ou -7.
Primeiro operando: 12
Segundo operando: 3
Resultado: 12 + 3 = 15
```

### Opção inválida

```
Opção: 7
Opção inválida: '7'. Introduza um número entre 1 e 5.
```

## Testes

A suite de testes usa apenas a biblioteca padrão e simula a entrada/saída da consola,
sem interação manual:

```bash
python3 -m unittest -v
```

Cobre o menu, as quatro operações, divisão por zero, entrada não numérica, opção inválida
e a saída da aplicação.

## Estrutura do repositório

```
calculator.py       # aplicação de consola (menu, operações e validações)
test_calculator.py  # testes com unittest
README.md           # pré-requisitos, execução e exemplos de utilização
```
