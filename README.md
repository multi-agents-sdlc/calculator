# calculator

Calculadora aritmética com domínio isolado (adição, subtração, multiplicação e divisão)
sobre inteiros e decimais.

## Comandos

```bash
pnpm install
pnpm test        # vitest run
pnpm typecheck   # tsc --noEmit
```

## Domínio (`src/domain`)

- `decimal.ts` — aritmética decimal exata com `{ coefficient: bigint, scale: number }`
  (`0.1 × 0.2 = 0.02`, sem erros de vírgula flutuante), parsing de operandos
  (`1`, `1.5`, `1,5`, `,5`, `+0.25`) e normalização (`2.50 → 2.5`, `10.00 → 10`, `-0 → 0`).
  Divisões não exatas são arredondadas às metades para cima em `MAX_DIVISION_SCALE` (20) casas.
- `calculator.ts` — caso de uso `calculate(operator, left, right)`; valida os operandos antes
  de calcular e devolve `{ value, formatted, isInteger, operator }`.
- `errors.ts` — erros tipados com `code` estável: `INVALID_OPERAND`, `DIVISION_BY_ZERO`,
  `UNSUPPORTED_OPERATOR`.

`formatted` usa `.` como separador decimal (representação canónica, sem zeros à direita
supérfluos). A localização para `,` é responsabilidade da camada de apresentação.

## Testes

| Ficheiro | Cobertura |
| --- | --- |
| `tests/addition.test.ts` | inteiros, decimais, negativos, zero, precisão, comutatividade |
| `tests/subtraction.test.ts` | resultados negativos, ausência de resíduo decimal, zero canónico |
| `tests/multiplication.test.ts` | regra de sinais, identidade do zero, `0,1 × 0,2` exato |
| `tests/division.test.ts` | decimais, resultados inteiros, sinais, dízimas, divisão por zero |
| `tests/validation.test.ts` | operandos vazios/não numéricos/formato inválido, operador inválido |
| `tests/formatting.test.ts` | normalização e apresentação de zeros à direita |
| `tests/acceptance-criteria.test.ts` | rastreabilidade AC-01…AC-12 e idempotência da suíte |

Os testes são puros, determinísticos e sem estado partilhado (cada caso cria os seus próprios
operandos), pelo que execuções consecutivas produzem resultados idênticos.
