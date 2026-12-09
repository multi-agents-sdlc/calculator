# Calculadora de consola

Aplicação local de linha de comandos para as quatro operações aritméticas
básicas: adição (`+`), subtração (`-`), multiplicação (`*`) e divisão (`/`).

Não requer autenticação, permissões especiais, rede nem acesso a ficheiros
externos para efetuar cálculos.

## Pré-requisitos

- [Node.js](https://nodejs.org/) **20 ou superior** (é usado o test runner nativo
  `node:test`).
- `npm` (incluído com o Node).

Verificar a versão instalada:

```bash
node --version   # deve ser >= v20
```

## Instalação

O projeto não tem dependências externas — não é necessário `npm install` para
arrancar. Se quiseres correr o fluxo completo:

```bash
npm install
```

Nada é descarregado da rede além do que já existe no repositório.

## Arranque

Comando único de arranque:

```bash
npm start
```

Equivalente (útil quando o pacote está instalado globalmente, via `bin`):

```bash
npm run calculadora   # atalho equivalente a npm start
node src/index.js     # execução direta do ponto de entrada
calculadora           # apenas se instalado com npm install -g .
```

A aplicação apresenta uma mensagem inicial e um prompt `> ` onde se introduzem
as expressões.

## Formato de entrada

```text
<número> <operador> <número>
```

- `<número>` — inteiro, decimal (com `.` como separador decimal) ou negativo.
- `<operador>` — um de `+`, `-`, `*`, `/`.
- Os operandos e o operador são separados por espaços.

Exemplos:

```text
2 + 3        → 5
10 - 4       → 6
6 * 7        → 42
9 / 3        → 3
7.5 / 2      → 3.75
-5 + 2       → -3
```

## Saída

Existem duas formas de terminar a aplicação, ambas com **código de saída 0**:

- escrever o comando `sair` e confirmar; ou
- sinalizar fim de entrada com `Ctrl+D` (EOF).

Qualquer outra entrada mantém a aplicação ativa.

## Testes

```bash
npm test              # corre a suite (node --test tests/)
npm run test:watch    # modo watch durante o desenvolvimento
npm run typecheck     # verificação estática de sintaxe de src/, tests/ e scripts/
npm run check         # typecheck + testes
```

## Estrutura do projeto

```text
.
├── package.json          # metadados, comando de arranque e de testes
├── scripts/
│   └── typecheck.mjs     # verificação estática (node --check) sobre o código
├── src/                  # código-fonte
│   ├── index.js          # ponto de entrada executável (readline ↔ app)
│   ├── app.js            # ciclo de interação: mensagem inicial, prompt, saída
│   ├── expression.js     # ponto de extensão do cálculo de expressões
│   └── messages.js       # textos apresentados ao utilizador
└── tests/                # testes automatizados
    ├── app.test.js       # testes do ciclo de interação (sem I/O real)
    └── cli.test.js       # testes de integração do ponto de entrada real
```

O transporte (`readline`, stdin/stdout) está isolado em `src/index.js`. A
aplicação em `src/app.js` recebe a função de escrita e é alimentada linha a
linha, o que a torna testável sem TTY nem processos.

## Estado atual

Esta entrega inicializa a estrutura do projeto, o ponto de entrada executável e
o ciclo de interação (arranque, prompt, comando de saída, EOF, código de saída
0). O **parsing e as quatro operações aritméticas** são implementados na tarefa
seguinte, substituindo `notImplementedExpression` em
[`src/expression.js`](src/expression.js) — o contrato do ciclo de interação já
está definido e não precisa de mudar. Até lá, cada expressão recebida é
confirmada com uma mensagem informativa e a aplicação permanece ativa.
