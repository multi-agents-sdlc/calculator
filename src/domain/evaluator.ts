import {
  CalculatorError,
  DIVISION_BY_ZERO_MESSAGE,
  EMPTY_EXPRESSION_MESSAGE,
  INTERNAL_ERROR_MESSAGE,
  missingOperandAfter,
  missingOperandBefore,
  missingOperator,
  syntaxError,
  unexpectedOperator,
  type CalculatorErrorPayload,
} from './errors.js';
import { tokenize, type Token } from './tokenizer.js';

export type CalculationResult =
  | { readonly ok: true; readonly expression: string; readonly value: number }
  | { readonly ok: false; readonly expression: string; readonly error: CalculatorErrorPayload };

/**
 * Valida e avalia uma expressão aritmética.
 *
 * Função pura: cada chamada parte de estado limpo, pelo que submeter a mesma
 * expressão inválida duas vezes produz exatamente o mesmo resultado e uma
 * submissão anterior não contamina a seguinte.
 *
 * Nunca lança exceções para erros de entrada ou erros matemáticos — devolve
 * sempre um {@link CalculationResult} com `ok: false` e um código estável.
 */
export function evaluate(expression: string): CalculationResult {
  try {
    const tokens = tokenize(expression);
    assertValidTokenSequence(tokens);
    const value = new Parser(tokens).parse();

    if (!Number.isFinite(value)) {
      throw new CalculatorError('DIVISION_BY_ZERO', DIVISION_BY_ZERO_MESSAGE);
    }

    return { ok: true, expression, value };
  } catch (error) {
    if (error instanceof CalculatorError) {
      return { ok: false, expression, error: error.toPayload() };
    }

    return {
      ok: false,
      expression,
      error: {
        code: 'INTERNAL_ERROR',
        message: INTERNAL_ERROR_MESSAGE,
        position: null,
        symbol: null,
      },
    };
  }
}

/** Variante que propaga {@link CalculatorError}; útil em fronteiras que mapeiam códigos. */
export function evaluateOrThrow(expression: string): number {
  const result = evaluate(expression);
  if (result.ok) {
    return result.value;
  }
  throw new CalculatorError(result.error.code, result.error.message, {
    position: result.error.position,
    symbol: result.error.symbol,
  });
}

/**
 * Valida a alternância número/operador antes de avaliar, garantindo que
 * operadores em falta, duplicados ou fora de posição são erros controlados.
 */
function assertValidTokenSequence(tokens: readonly Token[]): void {
  const first = tokens[0];

  if (!first) {
    throw new CalculatorError('SYNTAX_ERROR', EMPTY_EXPRESSION_MESSAGE);
  }

  if (first.type === 'operator') {
    throw missingOperandBefore(first.value, first.position);
  }

  const last = tokens[tokens.length - 1];

  if (last && last.type === 'operator') {
    throw missingOperandAfter(last.value, last.position);
  }

  for (let index = 1; index < tokens.length; index += 1) {
    const previous = tokens[index - 1];
    const current = tokens[index];

    if (!previous || !current) {
      break;
    }

    if (previous.type === 'number' && current.type === 'number') {
      throw missingOperator(previous.raw, current.raw, current.position);
    }

    if (previous.type === 'operator' && current.type === 'operator') {
      throw unexpectedOperator(current.value, current.position);
    }
  }
}

class Parser {
  private index = 0;

  constructor(private readonly tokens: readonly Token[]) {}

  parse(): number {
    const value = this.parseAddition();

    const remaining = this.tokens[this.index];
    if (remaining) {
      throw unexpectedOperator(
        remaining.type === 'operator' ? remaining.value : remaining.raw,
        remaining.position,
      );
    }

    return value;
  }

  private parseAddition(): number {
    let value = this.parseMultiplication();
    let token = this.tokens[this.index];

    while (token && token.type === 'operator' && (token.value === '+' || token.value === '-')) {
      this.index += 1;
      const right = this.parseMultiplication();
      value = token.value === '+' ? value + right : value - right;
      token = this.tokens[this.index];
    }

    return value;
  }

  private parseMultiplication(): number {
    let value = this.parseOperand();
    let token = this.tokens[this.index];

    while (token && token.type === 'operator' && (token.value === '*' || token.value === '/')) {
      this.index += 1;
      const right = this.parseOperand();

      if (token.value === '/') {
        if (right === 0) {
          throw new CalculatorError('DIVISION_BY_ZERO', DIVISION_BY_ZERO_MESSAGE, {
            position: token.position,
            symbol: token.value,
          });
        }
        value /= right;
      } else {
        value *= right;
      }

      if (!Number.isFinite(value)) {
        throw new CalculatorError('DIVISION_BY_ZERO', DIVISION_BY_ZERO_MESSAGE, {
          position: token.position,
          symbol: token.value,
        });
      }

      token = this.tokens[this.index];
    }

    return value;
  }

  private parseOperand(): number {
    const token = this.tokens[this.index];

    if (!token || token.type !== 'number') {
      const position = token ? token.position : 0;
      throw syntaxError(`Sintaxe inválida: operando em falta (posição ${position})`, {
        position,
      });
    }

    this.index += 1;
    return token.value;
  }
}
