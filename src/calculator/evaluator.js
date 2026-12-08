/**
 * Avaliação de expressões aritméticas.
 *
 * Camada pura: não conhece sessão, histórico nem terminal.
 */

export class CalculationError extends Error {
  /**
   * @param {string} message mensagem segura para apresentar ao utilizador
   * @param {string} code código estável do erro
   */
  constructor(message, code) {
    super(message);
    this.name = 'CalculationError';
    this.code = code;
  }
}

const OPERATORS = new Set(['+', '-', '*', '/', '(', ')']);

/**
 * @param {string} input expressão introduzida pelo utilizador
 * @returns {Array<{type: string, value: number|string}>}
 */
function tokenize(input) {
  const tokens = [];
  let index = 0;

  while (index < input.length) {
    const char = input[index];

    if (/\s/.test(char)) {
      index += 1;
      continue;
    }

    if (/[0-9]/.test(char)) {
      const start = index;
      while (index < input.length && /[0-9]/.test(input[index])) {
        index += 1;
      }
      if (input[index] === '.' && /[0-9]/.test(input[index + 1] ?? '')) {
        index += 1;
        while (index < input.length && /[0-9]/.test(input[index])) {
          index += 1;
        }
      }
      tokens.push({ type: 'number', value: Number(input.slice(start, index)) });
      continue;
    }

    if (OPERATORS.has(char)) {
      tokens.push({ type: char, value: char });
      index += 1;
      continue;
    }

    throw new CalculationError(
      `Carácter inválido na expressão: "${char}".`,
      'INVALID_CHARACTER',
    );
  }

  return tokens;
}

/**
 * Parser descendente recursivo: soma/subtração → produto/divisão → fator.
 *
 * @param {Array<{type: string, value: number|string}>} tokens
 */
function parseTokens(tokens) {
  let index = 0;

  const current = () => tokens[index];

  function parseFactor() {
    const token = current();

    if (token === undefined) {
      throw new CalculationError('Expressão incompleta.', 'UNEXPECTED_END');
    }

    if (token.type === 'number') {
      index += 1;
      return /** @type {number} */ (token.value);
    }

    if (token.type === '+') {
      index += 1;
      return parseFactor();
    }

    if (token.type === '-') {
      index += 1;
      return -parseFactor();
    }

    if (token.type === '(') {
      index += 1;
      const value = parseSum();
      if (current()?.type !== ')') {
        throw new CalculationError('Parênteses não fechados.', 'UNBALANCED_PARENTHESES');
      }
      index += 1;
      return value;
    }

    throw new CalculationError('Expressão inválida.', 'INVALID_EXPRESSION');
  }

  function parseProduct() {
    let value = parseFactor();

    while (current()?.type === '*' || current()?.type === '/') {
      const operator = current().type;
      index += 1;
      const right = parseFactor();

      if (operator === '*') {
        value *= right;
        continue;
      }

      if (right === 0) {
        throw new CalculationError(
          'Divisão por zero não é permitida.',
          'DIVISION_BY_ZERO',
        );
      }

      value /= right;
    }

    return value;
  }

  function parseSum() {
    let value = parseProduct();

    while (current()?.type === '+' || current()?.type === '-') {
      const operator = current().type;
      index += 1;
      const right = parseProduct();
      value = operator === '+' ? value + right : value - right;
    }

    return value;
  }

  return {
    parse() {
      const value = parseSum();
      if (index < tokens.length) {
        throw new CalculationError('Expressão inválida.', 'INVALID_EXPRESSION');
      }
      return value;
    },
  };
}

/**
 * Avalia uma expressão aritmética.
 *
 * @param {string} expression
 * @returns {number}
 * @throws {CalculationError} quando a expressão não é válida ou não é calculável
 */
export function evaluateExpression(expression) {
  const trimmed = String(expression ?? '').trim();

  if (trimmed === '') {
    throw new CalculationError('Expressão vazia.', 'EMPTY_EXPRESSION');
  }

  const value = parseTokens(tokenize(trimmed)).parse();

  if (!Number.isFinite(value)) {
    throw new CalculationError('Resultado não representável.', 'NON_FINITE_RESULT');
  }

  return value;
}
