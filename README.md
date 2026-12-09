# calculator

Calculadora de consola com as quatro operações aritméticas básicas
(adição, subtração, multiplicação e divisão).

Este repositório contém, nesta fase, o **núcleo funcional de cálculo**: um
módulo puro, sem I/O, reutilizável pela interface de consola (subtask seguinte)
e testável de forma unitária direta.

## Requisitos

- Node.js >= 20
- npm

## Instalação

```bash
npm install
```

## Comandos

| Comando             | Descrição                                         |
| ------------------- | ------------------------------------------------- |
| `npm test`          | Executa a suite de testes (Vitest, uma só execução) |
| `npm run test:watch`| Executa os testes em modo watch                    |
| `npm run typecheck` | Verifica os tipos TypeScript (`tsc --noEmit`)      |

## API do núcleo de cálculo

```ts
import {
  add,
  subtract,
  multiply,
  divide,
  calculate,
  formatNumber,
  DivisionByZeroError,
} from './src/index.ts';

add(2, 3); // 5
subtract(10, 4); // 6
multiply(6, 7); // 42
divide(9, 3); // 3
divide(7.5, 2); // 3.75
add(-5, 2); // -3

calculate(2, '+', 3); // 5 — despacho por operador ('+', '-', '*', '/')

formatNumber(7.5 / 2); // '3.75'
formatNumber(9 / 3); // '3'
```

### Contrato

- **Entradas:** dois operandos `number` finitos (IEEE 754, dupla precisão).
  Valores não numéricos, `NaN` ou `Infinity` originam `InvalidOperandError`
  (`code: 'INVALID_OPERAND'`).
- **Saída:** `number` finito. Não há arredondamento nem conversão silenciosa
  para inteiro — `7.5 / 2` devolve exatamente `3.75`.
- **Erro de domínio:** a divisão por zero (`5 / 0`, `0 / 0`, `5 / -0`) lança
  `DivisionByZeroError` (`code: 'DIVISION_BY_ZERO'`) em vez de devolver
  `Infinity` ou `NaN`. Nenhum valor de resultado é produzido.

### Política de formatação (`formatNumber`)

- Separador decimal `.`, independente de locale (nunca `,`).
- Sem zeros decimais supérfluos: `3` e não `3.0`.
- Sem arredondamento silencioso para inteiro.
- `-0` é normalizado para `0`.

A formatação é uma preocupação separada do cálculo: o domínio devolve sempre
`number`; a representação textual é obtida com `formatNumber`.

## Estrutura

```
src/
  index.ts              # ponto de entrada do núcleo (re-exports)
  domain/
    arithmetic.ts       # add, subtract, multiply, divide, calculate
    format.ts           # formatNumber (política de formatação)
    errors.ts           # CalculatorError, DivisionByZeroError, InvalidOperandError
test/
  arithmetic.test.ts    # critérios de aceitação das quatro operações e erros
  format.test.ts        # política de formatação da saída
```

## Fora do âmbito desta subtask

O parsing da linha de comandos (formato `<número> <operador> <número>`, mensagens
de erro na consola, comando de saída `sair`/EOF e código de saída 0) é
implementado na subtask seguinte, que reutiliza este módulo sem o alterar.
