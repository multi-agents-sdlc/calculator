/**
 * Avaliação de expressões aritméticas do terminal.
 *
 * Mantém-se isolada do histórico para que o registo de cálculos nunca influencie
 * o resultado devolvido ao utilizador.
 */

export class CalculationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CalculationError';
  }
}

const OPERATORS = new Set(['+', '-', '*', '/', '(', ')']);

const isDigit = (char) => char >= '0' && char <= '9';
const isBlank = (char) => char === ' ' || char === '\t';

/**
 * Converte a expressão em tokens simples (números, operadores e parênteses).
 * @param {string} source
 */
function tokenize(source) {
  const tokens = [];
  let index = 0;

  while (index < source.length) {
    const char = source[index];

    if (isBlank(char)) {
      index += 1;
      continue;
    }

    if (isDigit(char) || char === '.') {
      let raw = '';
      let dots = 0;

      while (index < source.length && (isDigit(source[index]) || source[index] === '.')) {
        if (source[index] === '.') {
          dots += 1;
          if (dots > 1) {
            throw new CalculationError(`Número inválido: ${raw}${source[index]}`);
          }
        }
        raw += source[index];
        index += 1;
      }

      const value = Number(raw);
      if (!Number.isFinite(value)) {
        throw new CalculationError(`Número inválido: ${raw}`);
      }

      tokens.push({ type: 'number', value, raw });
      continue;
    }

    if (OPERATORS.has(char)) {
      tokens.push({ type: char, raw: char });
      index += 1;
      continue;
    }

    throw new CalculationError(`Carácter inválido: ${char}`);
  }

  return tokens;
}

/** @param {Array<{type: string, value?: number}>} tokens */
function createParser(tokens) {
  let cursor = 0;

  const peek = () => tokens[cursor];
  const next = () => tokens[cursor++];

  function parseExpression() {
    let value = parseTerm();

    while (peek() && (peek().type === '+' || peek().type === '-')) {
      const operator = next().type;
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }

    return value;
  }

  function parseTerm() {
    let value = parseFactor();

    while (peek() && (peek().type === '*' || peek().type === '/')) {
      const operator = next().type;
      const right = parseFactor();

      if (operator === '/') {
        if (right === 0) {
          throw new CalculationError('Divisão por zero.');
        }
        value /= right;
      } else {
        value *= right;
      }
    }

    return value;
  }

  function parseFactor() {
    const token = peek();

    if (!token) {
      throw new CalculationError('Expressão incompleta.');
    }

    if (token.type === '+' || token.type === '-') {
      next();
      const value = parseFactor();
      return token.type === '-' ? -value : value;
    }

    return parsePrimary();
  }

  function parsePrimary() {
    const token = next();

    if (!token) {
      throw new CalculationError('Expressão incompleta.');
    }

    if (token.type === 'number') {
      return token.value;
    }

    if (token.type === '(') {
      const value = parseExpression();
      const closing = next();

      if (!closing || closing.type !== ')') {
        throw new CalculationError('Parêntese por fechar.');
      }

      return value;
    }

    if (token.type === ')') {
      throw new CalculationError('Parêntese inesperado.');
    }

    throw new CalculationError(`Operador inesperado: ${token.type}`);
  }

  return {
    parseExpression,
    hasMore: () => cursor < tokens.length,
    rest: () => tokens.slice(cursor).map((token) => token.raw).join(' '),
  };
}

/**
 * Calcula o valor de uma expressão aritmética.
 * @param {string} source
 * @returns {number}
 */
export function evaluateExpression(source) {
  if (typeof source !== 'string' || source.trim() === '') {
    throw new CalculationError('Expressão vazia.');
  }

  const tokens = tokenize(source);

  if (tokens.length === 0) {
    throw new CalculationError('Expressão vazia.');
  }

  const parser = createParser(tokens);
  const value = parser.parseExpression();

  if (parser.hasMore()) {
    throw new CalculationError(`Expressão inválida perto de: ${parser.rest()}.`);
  }

  if (!Number.isFinite(value)) {
    throw new CalculationError('Resultado inválido.');
  }

  return value;
}

/**
 * Formata o resultado para apresentação no terminal.
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new CalculationError('Resultado inválido.');
  }

  const rounded = Number(value.toPrecision(12));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}
