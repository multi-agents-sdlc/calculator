# Calculadora de consola

Aplicação de consola em Python que executa **adição, subtração, multiplicação e
divisão** através de um menu interativo. Não é preciso instalar nada além do
próprio Python: toda a lógica está em `calculator.py` e os testes usam apenas a
biblioteca padrão (`unittest`).

- [Requisitos de ambiente](#requisitos-de-ambiente)
- [Início rápido](#início-rápido)
- [Como iniciar a calculadora](#como-iniciar-a-calculadora)
- [Menu e operações](#menu-e-operações)
- [Exemplo de sessão](#exemplo-de-sessão)
- [Tratamento de erros](#tratamento-de-erros)
- [Executar os testes automatizados](#executar-os-testes-automatizados)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Resolução de problemas](#resolução-de-problemas)

## Requisitos de ambiente

- **Python 3.9 ou superior** (sem dependências externas).
- Terminal (bash, zsh, PowerShell ou prompt de comando).
- Execução a partir da **raiz do repositório** (a pasta que contém
  `calculator.py`).

Confirme a versão instalada:

```bash
python3 --version
# Python 3.11.4   (qualquer versão >= 3.9 serve)
```

> No Windows o interpretador costuma chamar-se `python` ou `py -3`. Nos exemplos
> seguintes, substitua `python3` por esse comando se necessário.

Não é preciso criar ambiente virtual nem instalar pacotes para executar a
aplicação ou os testes.

## Início rápido

Para confirmar em segundos que a calculadora funciona, sem menu interativo,
envie as respostas por pipe (opção `1`, operandos `2` e `3`, depois `0` para
sair):

```bash
printf '1\n2\n3\n0\n' | python3 calculator.py
```

A saída contém `Resultado da adição: 5` seguido de `Até à próxima!`.

## Como iniciar a calculadora

A partir da raiz do repositório:

```bash
python3 calculator.py
```

A aplicação apresenta o menu e fica à espera da opção escolhida. Para sair use a
opção `0` (ou `Ctrl+D` / `Ctrl+C`).

## Menu e operações

```
==============================
         CALCULADORA
==============================
  1 - Adição
  2 - Subtração
  3 - Multiplicação
  4 - Divisão
  0 - Sair
```

| Opção | Operação      | O que faz                    | Exemplo (1.º número, 2.º número) | Resultado |
| ----- | ------------- | ---------------------------- | -------------------------------- | --------- |
| `1`   | Adição        | Soma os dois números         | `12` e `8`                       | `20`      |
| `2`   | Subtração     | Subtrai o 2.º ao 1.º número  | `7` e `4`                        | `3`       |
| `3`   | Multiplicação | Multiplica os dois números   | `6` e `7`                        | `42`      |
| `4`   | Divisão       | Divide o 1.º número pelo 2.º | `10` e `4`                       | `2.5`     |
| `0`   | Saída         | Termina a aplicação sem erro | —                                | —         |

Notas de utilização:

- Escolha a opção, indique o **primeiro** e o **segundo** número e leia o
  resultado, apresentado como `Resultado da <operação>: <valor>`.
- Depois de cada resultado a aplicação volta a pedir uma opção: pode encadear
  quantas operações quiser na mesma sessão.
- Aceita números inteiros (`12`), decimais (`2.5`) e negativos (`-3`). A vírgula
  também funciona como separador decimal (`2,5` é igual a `2.5`).
- Os resultados inteiros são apresentados sem casas decimais (`6` em vez de
  `6.0`) e sem ruído de vírgula flutuante (`0.1 + 0.2` mostra `0.3`).

## Exemplo de sessão

Soma de `12` e `8`, seguida de uma divisão por zero, de uma opção inválida e da
saída (`$` representa o prompt do terminal; o texto depois de `:` é o que o
utilizador escreve):

```console
$ python3 calculator.py
==============================
         CALCULADORA
==============================
  1 - Adição
  2 - Subtração
  3 - Multiplicação
  4 - Divisão
  0 - Sair
Escolha uma opção: 1
Primeiro número: 12
Segundo número: 8
Resultado da adição: 20
Escolha uma opção: 4
Primeiro número: 7
Segundo número: 0
Erro: não é possível dividir por zero. Escolha outra operação.
Escolha uma opção: 9
Opção inválida. Escolha 1 (adição), 2 (subtração), 3 (multiplicação), 4 (divisão) ou 0 (sair).
Escolha uma opção: 0
Até à próxima!
```

## Tratamento de erros

A aplicação nunca termina inesperadamente por causa de uma entrada inválida:
mostra uma mensagem e volta a pedir a opção.

| Situação                               | Mensagem apresentada                                                                            | O que acontece                  |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------- |
| Divisão por zero (`0` como 2.º número) | `Erro: não é possível dividir por zero. Escolha outra operação.`                                 | Volta ao menu                   |
| Opção de menu inexistente (ex.: `9`)   | `Opção inválida. Escolha 1 (adição), 2 (subtração), 3 (multiplicação), 4 (divisão) ou 0 (sair).` | Volta ao menu                   |
| Operando não numérico (ex.: `abc`)     | `Número inválido. Introduza um valor numérico, por exemplo 12 ou 4,5.`                           | Volta ao menu                   |
| Operando vazio, `inf` ou `nan`         | `Número inválido. Introduza um valor numérico, por exemplo 12 ou 4,5.`                           | Volta ao menu                   |
| Opção `0`                              | `Até à próxima!`                                                                                 | Termina com código de saída `0` |
| Fim do input (`Ctrl+D`)                | `Até à próxima!`                                                                                 | Termina com código de saída `0` |

`Ctrl+C` também encerra a aplicação sem erro (código de saída `0`).

## Executar os testes automatizados

A partir da raiz do repositório, sem instalar nada:

```bash
python3 -m unittest discover -s tests -t . -v
```

Saída esperada (o número de testes e o tempo variam; o importante é terminar
com `OK`):

```console
..................
----------------------------------------------------------------------
Ran 37 tests in 0.002s

OK
```

Outras formas de execução:

```bash
# apenas o módulo de testes da calculadora
python3 -m unittest tests.test_calculator -v

# apenas os testes que validam este README
python3 -m unittest tests.test_readme -v

# alternativa, se tiver o pytest instalado
python3 -m pytest tests -v
```

Os testes cobrem as funções de cálculo, a validação de números, o conteúdo do
menu, cada operação com resultado correto, divisão por zero, opção e operandos
inválidos e o encerramento pela opção de saída. `tests/test_readme.py`
acrescenta o contrato da documentação: garante que este README continua a
documentar o comando de arranque, as cinco opções do menu, as mensagens de erro
reais e o comando de testes, e que o exemplo de sessão acima reproduz de facto a
saída da aplicação.

## Estrutura do projeto

```text
.
├── calculator.py            # menu interativo + funções de cálculo
├── tests/
│   ├── __init__.py
│   ├── test_calculator.py   # testes automatizados (unittest)
│   └── test_readme.py       # testes que validam a documentação
└── README.md
```

`calculator.py` separa as regras puras (`add`, `subtract`, `multiply`,
`divide`, `parse_number`, `format_result`) do ciclo interativo (`run`), que
recebe as funções de entrada e saída por parâmetro — é isso que torna os testes
determinísticos, sem depender do terminal.

## Resolução de problemas

| Sintoma                                                  | Causa provável                                         | Solução                                                                |
| -------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------- |
| `python3: command not found`                             | Python não instalado ou com outro nome                 | Instale Python 3.9+ ou use `python` / `py -3` em vez de `python3`       |
| `python3: can't open file 'calculator.py'`               | Comando executado fora da raiz do repositório          | `cd` para a pasta do repositório e repita o comando                     |
| `ModuleNotFoundError: No module named 'calculator'`      | Testes executados fora da raiz ou sem `-t .`           | Corra `python3 -m unittest discover -s tests -t . -v` na raiz do repo   |
| A aplicação "não reage" depois de um erro                | Está a aguardar nova opção (comportamento esperado)    | Introduza `1`–`4` para calcular ou `0` para sair                        |
| Resultado decimal com vírgula                            | Locale do terminal vs. separador aceite                | A aplicação aceita ponto e vírgula; a saída usa sempre ponto            |
