# calculator

Calculadora com núcleo de **precisão decimal exato** e **erros de domínio tipados**.

## Núcleo de domínio

```
src/
  domain/
    decimal.ts      # representação decimal (bigint + escala), parsing, formatação, arredondamento
    errors.ts       # erros tipados: DIVISION_BY_ZERO, INVALID_OPERAND
    operations.ts   # add / subtract / multiply / divide (÷ com erro de domínio)
    calculator.ts   # caso de uso `calculate`: valida, executa e devolve o display
  index.ts
```

Os valores são representados por `{ coefficient: bigint, scale: number }`
(`coefficient / 10^scale`), pelo que a aritmética é exata e isenta de artefactos
de vírgula flutuante: `0.1 + 0.2` apresenta-se como `"0.3"`.

## Contrato da divisão (`÷`)

| Regra | Comportamento |
| --- | --- |
| `9 ÷ 2` | `"4.5"` |
| `0 ÷ 5` | `"0"` |
| `-7.5 ÷ 2.5` | `"-3"` (regra de sinal; sem casas decimais supérfluas) |
| `1 ÷ 3` | arredondado a `DECIMAL_PRECISION` = 10 casas: `"0.3333333333"` |
| `10 ÷ 0` | erro tipado `DIVISION_BY_ZERO` com mensagem `"Divisão por zero"`, **sem** resultado numérico |
| operando vazio / não numérico | erro tipado `INVALID_OPERAND` que identifica o operando (`A` ou `B`); a operação não é executada |

O arredondamento usa a regra *half away from zero*, aplicada simetricamente a
positivos e negativos. Os erros são **valores** devolvidos (`{ ok: false, error }`),
nunca exceções não controladas.

## Uso

```ts
import { calculate } from './src/index.js';

calculate('divide', '9', '2');
// { ok: true, operation: 'divide', symbol: '÷', value: { coefficient: 45n, scale: 1 }, display: '4.5', ... }

calculate('divide', '10', '0');
// { ok: false, operation: 'divide', symbol: '÷', error: { code: 'DIVISION_BY_ZERO', message: 'Divisão por zero' } }
```

Operandos aceitam sinal opcional, inteiros e decimais com `.` ou `,`.

## Desenvolvimento

```bash
pnpm install
pnpm typecheck   # tsc --noEmit
pnpm test        # vitest run
```
