# calculator

Calculadora de consola com menu interativo (adição, subtração, multiplicação e
divisão). Sem dependências externas: requer apenas Node.js 18 ou superior.

## Requisitos

- Node.js >= 18
- pnpm (ou npm/yarn, os comandos são equivalentes)

## Instalação

```bash
pnpm install
```

O projeto não tem dependências de runtime nem de desenvolvimento, pelo que a
instalação apenas valida o `package.json`.

## Executar a calculadora

```bash
pnpm start
# ou: node src/index.js
```

Menu apresentado ao arrancar:

```
Calculadora
  1) Adição
  2) Subtração
  3) Multiplicação
  4) Divisão
  5) Sair
Opção:
```

Fluxo de utilização:

1. Escolhe uma opção de 1 a 5 e prime Enter.
2. Introduz o primeiro número e prime Enter.
3. Introduz o segundo número e prime Enter.
4. O resultado aparece como `Resultado: <valor>` e o menu é apresentado
   novamente para uma nova operação.

Exemplo de sessão (adição 2 + 3):

```
Calculadora
  1) Adição
  2) Subtração
  3) Multiplicação
  4) Divisão
  5) Sair
Opção: 1
Adição
Primeiro número: 2
Segundo número: 3
Resultado: 5
```

Notas de utilização:

- Os operandos aceitam inteiros, decimais (`.` ou `,`) e notação científica,
  incluindo valores negativos (`-3.5`, `1e3`, `-,5`).
- Introduzir uma opção de menu ou um operando inválido mostra uma mensagem de
  erro e volta a pedir a mesma entrada sem terminar a aplicação.
- Dividir por zero mostra `Erro: não é possível dividir por zero.` e a aplicação
  continua disponível.
- Escolher a opção `5` termina a aplicação com a mensagem `Até breve!`.

## Testes

```bash
pnpm test
```

Equivalente a `node --test test/`. A suite cobre:

- operações puras (`test/operations.test.js`): adição, subtração,
  multiplicação e divisão; valores positivos, negativos, zero e decimais;
  divisão por zero; validação de operandos e despacho de operações;
- adição e subtração (`test/addition-subtraction.test.js`): contratos das
  operações puras e fluxo do menu, cobrindo `2 + 3 = 5`, `7 - 2 = 5`,
  operandos negativos, zero, decimais (`.` e `,`), várias operações seguidas,
  entradas inválidas e saída da aplicação;
- fluxo da sessão (`test/session.test.js`): menu, prompts, resultados, erros de
  opção/operando inválidos, divisão por zero e saída;
- integração com streams (`test/menu.test.js`): a aplicação completa a correr
  sobre `stdin`/`stdout` simulados;
- integração com processo real (`test/cli.addition-subtraction.test.js`): corre
  `node src/index.js` como o README documenta e valida, via `stdin`/`stdout`
  reais, a adição e a subtração (`2 + 3 = 5`, `7 - 2 = 5`, negativos, zero e
  decimais), a recuperação de entradas inválidas e a saída com código `0`.

Verificação de sintaxe sem compilador:

```bash
pnpm syntaxcheck
```

## Estrutura

```
src/operations.js   operações aritméticas puras e erros de domínio
src/session.js      máquina de estados do menu (sem I/O)
src/menu.js         ligação da sessão a streams (readline)
src/index.js        ponto de entrada
test/               testes com node:test
```
