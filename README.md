# Calculadora de consola

Calculadora aritmética simples em Python, executada no terminal, com um menu
interativo para adição, subtração, multiplicação e divisão.

A aplicação não usa base de dados, rede nem autenticação: toda a interação
acontece através da entrada e saída padrão (stdin/stdout), pelo que corre
localmente sem qualquer configuração adicional.

## Funcionalidades

- Menu com adição, subtração, multiplicação, divisão e saída.
- Regresso ao menu após cada operação, sem reiniciar a aplicação.
- Mensagem de erro clara para divisão por zero, sem calcular resultado inválido
  e sem terminar a aplicação.
- Rejeição de operandos não numéricos, com pedido de nova introdução.
- Aviso de opção inválida no menu, voltando a apresentar as opções.
- Saída limpa (exit code `0`) ao escolher a opção `0`.

## Pré-requisitos

| Requisito | Detalhe |
| --- | --- |
| Python | 3.9 ou superior (`python3 --version`) |
| Dependências | Nenhuma — usa apenas a biblioteca padrão |
| Instalação | Não é necessário `pip install` nem ambiente virtual |
| Base de dados / rede | Não aplicável |

Confirme a versão de Python instalada:

```bash
python3 --version
```

## Execução

A partir da raiz do repositório:

```bash
python3 calculadora.py
```

No Windows, o executável costuma chamar-se `python`:

```bash
python calculadora.py
```

Ao iniciar, é apresentado o menu:

```text
Bem-vindo à calculadora de consola!

=== Calculadora ===
1 - Adição
2 - Subtração
3 - Multiplicação
4 - Divisão
0 - Sair
Opção:
```

Introduza o número da opção pretendida, seguido de `Enter`, e depois os dois
operandos quando solicitados. Aceitam-se inteiros (`12`), decimais com ponto
(`3.5`) ou com vírgula (`3,5`) e números negativos (`-7`).

## Exemplos de utilização

### Adição (opção `1`)

```text
Opção: 1
Primeiro número: 2
Segundo número: 3
Resultado: 2 + 3 = 5
```

### Subtração (opção `2`)

```text
Opção: 2
Primeiro número: 10
Segundo número: 4
Resultado: 10 - 4 = 6
```

### Multiplicação (opção `3`)

```text
Opção: 3
Primeiro número: 7
Segundo número: 6
Resultado: 7 * 6 = 42
```

### Divisão (opção `4`)

```text
Opção: 4
Primeiro número: 8
Segundo número: 2
Resultado: 8 / 2 = 4
```

### Saída (opção `0`)

```text
Opção: 0
A sair da calculadora. Até breve!
```

A aplicação termina de imediato, sem executar operações pendentes.

## Situações de erro

### Divisão por zero

O erro é apresentado e a aplicação mantém-se ativa, voltando ao menu:

```text
Opção: 4
Primeiro número: 5
Segundo número: 0
Erro: não é possível dividir por zero. Introduza um divisor diferente de zero.

=== Calculadora ===
...
```

### Operando não numérico

A entrada é rejeitada e o mesmo operando é pedido novamente:

```text
Opção: 1
Primeiro número: abc
Entrada inválida: introduza um número, por exemplo 12, -3 ou 3.5.
Primeiro número: 2
Segundo número: 3
Resultado: 2 + 3 = 5
```

### Opção de menu inválida

```text
Opção: 9
Opção inválida. Escolha 1, 2, 3, 4 ou 0 para sair.

=== Calculadora ===
...
```

## Testes

A suite de testes usa apenas `unittest` da biblioteca padrão:

```bash
python3 -m unittest -v
```

Os testes cobrem as quatro operações, o formato dos resultados, a apresentação
do menu, o regresso ao menu após cada operação, a divisão por zero, a validação
de operandos não numéricos, a opção inválida e a saída da aplicação.

## Estrutura do repositório

```text
.
├── calculadora.py       # aplicação de consola e lógica aritmética
├── test_calculadora.py  # testes unitários e do fluxo interativo
└── README.md            # esta documentação
```
