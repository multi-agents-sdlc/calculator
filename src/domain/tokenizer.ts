import {
  CalculatorError,
  INVALID_NUMBER_MESSAGE,
  isSupportedOperator,
  unknownOperatorMessage,
  type SupportedOperator,
} from './errors.js';

export interface NumberToken {
  readonly type: 'number';
  readonly value: number;
  readonly raw: string;
  /** Índice (0-based) do primeiro caractere do número na expressão original. */
  readonly position: number;
}

export interface OperatorToken {
  readonly type: 'operator';
  readonly value: SupportedOperator;
  /** Índice (0-based) do operador na expressão original. */
  readonly position: number;
}

export type Token = NumberToken | OperatorToken;

const NUMBER_PATTERN = /^\d+(\.\d+)?$/;
const LETTER_PATTERN = /\p{L}/u;
const WHITESPACE_PATTERN = /\s/;
const DIGIT_PATTERN = /\d/;

/**
 * Converte a expressão em tokens posicionados.
 *
 * Lança {@link CalculatorError} com código `INVALID_NUMBER` para letras/texto
 * e `UNKNOWN_OPERATOR` para símbolos fora da lista fechada de operadores.
 */
export function tokenize(input: string): Token[] {
  if (typeof input !== 'string') {
    throw new CalculatorError('INVALID_NUMBER', INVALID_NUMBER_MESSAGE);
  }

  const tokens: Token[] = [];
  let index = 0;

  while (index < input.length) {
    const char = input.charAt(index);

    if (WHITESPACE_PATTERN.test(char)) {
      index += 1;
      continue;
    }

    if (DIGIT_PATTERN.test(char) || char === '.') {
      const token = readNumber(input, index);
      tokens.push(token);
      index = token.position + token.raw.length;
      continue;
    }

    if (isSupportedOperator(char)) {
      tokens.push({ type: 'operator', value: char, position: index });
      index += 1;
      continue;
    }

    if (LETTER_PATTERN.test(char)) {
      throw new CalculatorError('INVALID_NUMBER', INVALID_NUMBER_MESSAGE, {
        position: index,
        symbol: char,
      });
    }

    throw new CalculatorError('UNKNOWN_OPERATOR', unknownOperatorMessage(char), {
      position: index,
      symbol: char,
    });
  }

  return tokens;
}

function readNumber(input: string, start: number): NumberToken {
  let end = start;

  while (end < input.length) {
    const char = input.charAt(end);
    if (DIGIT_PATTERN.test(char) || char === '.') {
      end += 1;
      continue;
    }
    break;
  }

  const raw = input.slice(start, end);

  if (!NUMBER_PATTERN.test(raw)) {
    throw new CalculatorError('INVALID_NUMBER', INVALID_NUMBER_MESSAGE, { position: start });
  }

  const value = Number(raw);

  if (!Number.isFinite(value)) {
    throw new CalculatorError('INVALID_NUMBER', INVALID_NUMBER_MESSAGE, { position: start });
  }

  return { type: 'number', value, raw, position: start };
}
