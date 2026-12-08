/**
 * Avaliação de expressões aritméticas.
 *
 * Camada de domínio pura: não conhece o terminal, o histórico nem o formato de
 * saída. Apenas transforma texto numa expressão válida e devolve um número.
 */

/** Erro de domínio para expressões inválidas (mensagem sempre apresentável ao utilizador). */
export class CalculationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CalculationError';
  }
}

const OPERATORS = new Set(['+', '-', '*', '/', '%']);

/**
 * Converte a expressão em tokens.
 * @param {string} input
 * @returns {Array<{ type: 'number' | 'operator' | 'paren', value: number | string }>}
 */
function tokenize(input) {
  /** @type {Array<{ type: 'number' | 'operator' | 'paren', value: number | string }>} */
  const tokens = [];
  let index = 0;

  while (index < input.length) {
    const char = input[index];

    if (char === ' ' || char === '\t') {
      index += 1;
      continue;
    }

    if ((char >= '0' && char <= '9') || char === '.') {
      const start = index;
      let separators = 0;

      while (index < input.length) {
        const current = input[index];
        if (current === '.') {
          separators += 1;
        } else if (!(current >= '0' && current <= '9')) {
          break;
        }
        index += 1;
      }

      const raw = input.slice(start, index);
      if (separators > 1 || raw === '.') {
        throw new CalculationError(`Número inválido: "${raw}".`);
      }

      tokens.push({ type: 'number', value: Number(raw) });
      continue;
    }

    if (OPERATORS.has(char)) {
      tokens.push({ type: 'operator', value: char });
      index += 1;
      continue;
    }

    if (char === '(' || char === ')') {
      tokens.push({ type: 'paren', value: char });
      index += 1;
      continue;
    }

    throw new CalculationError(`Carácter inválido na expressão: "${char}".`);
  }

  return tokens;
}

/**
 * Parser descendente recursivo com precedência de operadores.
 * @param {Array<{ type: string, value: number | string }>} tokens
 * @returns {number}
 */
function parse(tokens) {
  let position = 0;

  const peek = () => tokens[position];

  /** @returns {number} */
  function parseExpression() {
    let value = parseTerm();
    let token = peek();

    while (token && token.type === 'operator' && (token.value === '+' || token.value === '-')) {
      position += 1;
      const right = parseTerm();
      value = token.value === '+' ? value + right : value - right;
      token = peek();
    }

    return value;
  }

  /** @returns {number} */
  function parseTerm() {
    let value = parseUnary();
    let token = peek();

    while (token && token.type === 'operator' && (token.value === '*' || token.value === '/' || token.value === '%')) {
      position += 1;
      const operator = token.value;
      const right = parseUnary();

      if ((operator === '/' || operator === '%') && right === 0) {
        throw new CalculationError('Divisão por zero não é permitida.');
      }

      if (operator === '*') {
        value *= right;
      } else if (operator === '/') {
        value /= right;
      } else {
        value %= right;
      }

      token = peek();
    }

    return value;
  }

  /** @returns {number} */
  function parseUnary() {
    const token = peek();

    if (token && token.type === 'operator' && (token.value === '-' || token.value === '+')) {
      position += 1;
      const value = parseUnary();
      return token.value === '-' ? -value : value;
    }

    return parsePrimary();
  }

  /** @returns {number} */
  function parsePrimary() {
    const token = peek();

    if (!token) {
      throw new CalculationError('Expressão incompleta.');
    }

    if (token.type === 'number') {
      position += 1;
      return Number(token.value);
    }

    if (token.type === 'paren' && token.value === '(') {
      position += 1;
      const value = parseExpression();
      const closing = peek();

      if (!closing || closing.type !== 'paren' || closing.value !== ')') {
        throw new CalculationError('Parêntese não fechado.');
      }

      position += 1;
      return value;
    }

    throw new CalculationError(`Elemento inesperado na expressão: "${token.value}".`);
  }

  const result = parseExpression();

  if (position < tokens.length) {
    throw new CalculationError(`Elemento inesperado na expressão: "${tokens[position].value}".`);
  }

  return result;
}

/**
 * Avalia uma expressão aritmética simples (`+ - * / %`, parênteses e sinais).
 * @param {string} input
 * @returns {number}
 * @throws {CalculationError} quando a expressão é inválida
 */
export function evaluateExpression(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    throw new CalculationError('Introduz uma expressão para calcular.');
  }

  const tokens = tokenize(input);
  if (tokens.length === 0) {
    throw new CalculationError('Introduz uma expressão para calcular.');
  }

  const value = parse(tokens);

  if (!Number.isFinite(value)) {
    throw new CalculationError('O resultado não é um número finito.');
  }

  return value;
}

/**
 * Formata o número para apresentação, removendo ruído de vírgula flutuante.
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  const rounded = Math.round(value * 1e10) / 1e10;
  const normalized = rounded === 0 ? 0 : rounded;
  return String(normalized);
}
