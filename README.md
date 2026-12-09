# calculator

Calculadora de consola com menu interativo: adição, subtração, multiplicação e divisão.

## Requisitos

- Node.js 18 ou superior (testado com Node.js 20).

## Instalação

O projeto não tem dependências externas, mas o comando abaixo garante que o
ambiente está pronto:

```bash
npm install
```

## Iniciar a calculadora

```bash
npm start
```

É apresentado um menu interativo:

```
==== Calculadora ====
Escolha uma operação:
  1 - Adição
  2 - Subtração
  3 - Multiplicação
  4 - Divisão
  5 - Sair
Opção: _
```

Escolha a opção, introduza os dois números (aceita negativos e decimais com
`.` ou `,`) e o resultado é apresentado. A aplicação volta ao menu após cada
operação, incluindo quando ocorre um erro:

- divisão por zero → `Erro: Não é possível dividir por zero.`
- opção de menu inválida → `Erro: Opção inválida: "..."`.
- operando inválido → `Erro: Valor inválido para o primeiro operando: ...`

A opção `5` (Sair) termina a aplicação sem erro.

## Executar os testes automatizados

```bash
npm test
```

A suíte usa o test runner nativo do Node (`node --test`) e cobre:

- `tests/calculator.test.js` — regras aritméticas, divisão por zero e validação
  de opções/operandos.
- `tests/cli.test.js` — fluxo do menu interativo, mensagens de erro e saída,
  com I/O falso (sem terminal real).
- `tests/process.test.js` — arranque do binário real, entrada/saída por pipe,
  código de saída e comandos documentados neste README.

Verificação rápida de sintaxe dos módulos:

```bash
npm run typecheck
```

## Estrutura

```
src/calculator.js   regras aritméticas puras e erros de domínio
src/cli.js          ciclo do menu interativo (I/O injetado)
src/index.js        entrypoint que liga o menu a stdin/stdout
tests/              testes unitários, de fluxo e de processo
```
