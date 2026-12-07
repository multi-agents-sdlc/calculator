/**
 * Avaliação de expressões aritméticas sem `eval`.
 *
 * O parser é um descendente recursivo com a precedência habitual:
 *   expression := term (('+' | '-') term)*
 *   term       := factor (('*' | '/') factor)*
 *   factor     := ('+' | '-') factor | '(' expression ')' | number
 */

export type CalculationErrorCode =
  | 'INCOMPLETE_EXPRESSION'
  | 'INVALID_EXPRESSION'
  | 'MALFORMED_NUMBER'
  | 'DIVISION_BY_ZERO'
  | 'RESULT_OUT_OF_RANGE';

export class CalculationError extends Error {
  readonly code: CalculationErrorCode;

  constructor(code: CalculationErrorCode, message: string) {
    super(message);
    this.name = 'CalculationError';
    this.code = code;
  }
}

/** Limite defensivo para não bloquear o separador de eventos do browser. */
export const MAX_EXPRESSION_LENGTH = 120;

/** Casas decimais preservadas ao normalizar resultados em vírgula flutuante. */
const RESULT_DECIMALS = 10;

const DIGIT = /[0-9]/;
const DECIMAL_SEPARATOR = '.';

const SPACE = /\s/;

/**
 * Normaliza o resultado para eliminar ruído de vírgula flutuante
 * (por exemplo `0.1 + 0.2` devolve `0.3` em vez de `0.30000000000000004`).
 */
export function normalizeResult(value: number): number {
  const factor = 10 ** RESULT_DECIMALS;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function evaluateExpression(rawExpression: string): number {
  const input = rawExpression.trim();

  if (input.length === 0) {
    throw new CalculationError(
      'INCOMPLETE_EXPRESSION',
      'Escreve uma expressão para calcular, por exemplo 2 + 2.',
    );
  }

  if (input.length > MAX_EXPRESSION_LENGTH) {
    throw new CalculationError(
      'INVALID_EXPRESSION',
      `A expressão não pode ter mais de ${MAX_EXPRESSION_LENGTH} caracteres.`,
    );
  }

  let position = 0;

  const skipSpaces = (): void => {
    while (position < input.length && SPACE.test(input.charAt(position))) {
      position += 1;
    }
  };

  const currentChar = (): string => input.charAt(position);

  const parseNumber = (): number => {
    skipSpaces();
    const start = position;

    while (position < input.length && (DIGIT.test(input.charAt(position)) || input.charAt(position) === DECIMAL_SEPARATOR)) {
      position += 1;
    }

    const text = input.slice(start, position);

    if (text.length === 0) {
      const offender = currentChar();
      throw new CalculationError(
        'INVALID_EXPRESSION',
        offender.length > 0
          ? `Carácter inválido na expressão: "${offender}".`
          : 'A expressão termina de forma inesperada.',
      );
    }

    const decimalSeparators = text.split(DECIMAL_SEPARATOR).length - 1;

    if (decimalSeparators > 1) {
      throw new CalculationError('MALFORMED_NUMBER', `Número inválido: "${text}".`);
    }

    const value = Number(text);

    if (!Number.isFinite(value)) {
      throw new CalculationError('MALFORMED_NUMBER', `Número inválido: "${text}".`);
    }

    return value;
  };

  const parseFactor = (): number => {
    skipSpaces();
    const char = currentChar();

    if (char === '(') {
      position += 1;
      const value = parseExpression();
      skipSpaces();

      if (currentChar() !== ')') {
        throw new CalculationError('INVALID_EXPRESSION', 'Falta fechar um parêntese.');
      }

      position += 1;
      return value;
    }

    if (char === '-') {
      position += 1;
      return -parseFactor();
    }

    if (char === '+') {
      position += 1;
      return parseFactor();
    }

    return parseNumber();
  };

  const parseTerm = (): number => {
    let value = parseFactor();

    for (;;) {
      skipSpaces();
      const operator = currentChar();

      if (operator !== '*' && operator !== '/') {
        return value;
      }

      position += 1;
      const right = parseFactor();

      if (operator === '/') {
        if (right === 0) {
          throw new CalculationError('DIVISION_BY_ZERO', 'Não é possível dividir por zero.');
        }
        value /= right;
      } else {
        value *= right;
      }
    }
  };

  function parseExpression(): number {
    let value = parseTerm();

    for (;;) {
      skipSpaces();
      const operator = currentChar();

      if (operator !== '+' && operator !== '-') {
        return value;
      }

      position += 1;
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
  }

  const result = parseExpression();
  skipSpaces();

  if (position < input.length) {
    throw new CalculationError(
      'INVALID_EXPRESSION',
      `Carácter inesperado na expressão: "${currentChar()}".`,
    );
  }

  if (!Number.isFinite(result)) {
    throw new CalculationError('RESULT_OUT_OF_RANGE', 'O resultado é demasiado grande para ser calculado.');
  }

  return normalizeResult(result);
}
