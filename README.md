# calculator

Calculadora com validação explícita de operandos, operadores e erros matemáticos.

## Uso

```bash
npm start          # REPL: uma expressão por linha, Ctrl+D para sair
npm test           # testes (node --test)
npm run typecheck  # verificação sintática de todos os módulos
```

A mesma API está disponível programaticamente:

```js
import { evaluateExpression, createCalculatorSession } from './src/calculator.js';

evaluateExpression('7 + 3');
// { ok: true, value: 10 }

evaluateExpression('5 $ 3');
// { ok: false, error: { code: 'INVALID_OPERATOR',
//     message: "Operador inválido: '$' não é suportado. Operadores válidos: + - * /",
//     position: 2, operator: '$' } }

const session = createCalculatorSession();
session.submit('abc + 2'); // erro controlado
session.submit('7 + 3');   // { ok: true, value: 10 } — sessão continua utilizável
```

`evaluateExpression` e `session.submit` **nunca lançam exceções**: qualquer entrada
inválida devolve `{ ok: false, error }` com um código estável, uma mensagem em
português e, quando aplicável, a posição (0-based) do primeiro carácter problemático.

## Contrato de erros

| Código | Quando | Mensagem |
| --- | --- | --- |
| `INVALID_TOKEN` | texto não numérico onde era esperado um operando | `Entrada inválida: introduza apenas números` |
| `INVALID_OPERATOR` | carácter que parece operador mas não é suportado | `Operador inválido: '<char>' não é suportado. Operadores válidos: + - * /` |
| `DIVISION_BY_ZERO` | divisão ou resto por zero | `Erro: divisão por zero não é permitida` |
| `EMPTY_EXPRESSION` | expressão vazia, só com espaços ou não textual | `Entrada inválida: introduza uma expressão` |
| `MALFORMED_EXPRESSION` | operando em falta, operandos colados, unário isolado | `Expressão inválida: <detalhe>` |
| `RESULT_OVERFLOW` | resultado não finito | `Erro: resultado fora do intervalo suportado` |
| `INTERNAL_ERROR` | falha inesperada (sem detalhes internos) | `Erro interno: não foi possível calcular a expressão` |

## Regras de validação (explícitas)

- Operandos: apenas dígitos ASCII, com no máximo um separador decimal (`.` ou `,`)
  entre dígitos. `12.5` e `12,5` são aceites e valem o mesmo.
- Formatos fora do domínio são **rejeitados** com `INVALID_TOKEN`, não convertidos:
  `1e3`, `0x10`, `1.2.3`, `.5`, `12.`, `12abc`. Esta é uma decisão deliberada —
  nada é silenciosamente transformado em `0` ou em `NaN` propagado.
- Caracteres de texto (`abc`) resultam em `INVALID_TOKEN` na posição do primeiro
  carácter inválido; símbolos não suportados (`$`, `^`, `(`, `)`) resultam em
  `INVALID_OPERATOR`, também com posição.
- Operadores suportados: `+ - * /` e `%` (resto). O resto por zero é reportado
  com o mesmo `DIVISION_BY_ZERO` da divisão por zero.
- Uma expressão inválida nunca devolve `Infinity` nem `NaN`, e o processo continua
  disponível para receber nova expressão sem reinício.

## Estrutura

- `src/errors.js` — códigos, mensagens e `ExpressionError`.
- `src/tokenizer.js` — tokenização e validação de operandos/caracteres.
- `src/parser.js` — avaliação com precedência e deteção de divisão por zero.
- `src/calculator.js` — camada de aplicação: resultados públicos e sessão sem estado.
- `src/format.js` — formatação de saída para a CLI.
- `src/cli.js` — REPL que sobrevive a erros de entrada.
