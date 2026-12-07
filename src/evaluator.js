/**
 * Avaliação de expressões aritméticas escritas no terminal.
 *
 * Parser recursivo-descendente sem dependências externas: suporta `+ - * / % ^`,
 * parênteses, sinais unários e números decimais.
 */

/** Erro de domínio para entradas inválidas do utilizador. */
export class EvaluationError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'EvaluationError';
  }
}

const DIGIT_OR_DOT = /[0-9.]/;
const WHITESPACE = /\s/;
const OPERATORS = '+-*/%^()';

/**
 * @typedef {{ type: 'number', value: number }} NumberToken
 * @typedef {{ type: 'operator', value: string }} OperatorToken
 * @typedef {NumberToken | OperatorToken} Token
 */

/**
 * @param {string} source
 * @returns {Token[]}
 */
function tokenize(source) {
  /** @type {Token[]} */
  const tokens = [];
  let index = 0;

  while (index < source.length) {
    const char = source[index];

    if (WHITESPACE.test(char)) {
      index += 1;
      continue;
    }

    if (DIGIT_OR_DOT.test(char)) {
      const start = index;
      while (index < source.length && DIGIT_OR_DOT.test(source[index])) {
        index += 1;
      }
      const raw = source.slice(start, index);
      if ((raw.match(/\./g) ?? []).length > 1) {
        throw new EvaluationError(`Número inválido: ${raw}.`);
      }
      const value = Number(raw);
      if (!Number.isFinite(value)) {
        throw new EvaluationError(`Número inválido: ${raw}.`);
      }
      tokens.push({ type: 'number', value });
      continue;
    }

    if (OPERATORS.includes(char)) {
      tokens.push({ type: 'operator', value: char });
      index += 1;
      continue;
    }

    throw new EvaluationError(`Carácter inválido: ${char}.`);
  }

  return tokens;
}

/**
 * Calcula a expressão e devolve o valor numérico.
 *
 * @param {string} expression
 * @returns {number}
 */
export function evaluate(expression) {
  if (typeof expression !== 'string' || expression.trim() === '') {
    throw new EvaluationError('expressão vazia.');
  }

  const tokens = tokenize(expression);
  if (tokens.length === 0) {
    throw new EvaluationError('expressão vazia.');
  }

  let cursor = 0;

  /** @returns {Token} */
  const peek = () => {
    const token = tokens[cursor];
    if (token === undefined) {
      throw new EvaluationError('expressão incompleta.');
    }
    return token;
  };

  /** @param {string} value */
  const isOperator = (value) => peek().type === 'operator' && peek().value === value;

  /** @param {string} value */
  const consumeOperator = (value) => {
    if (!isOperator(value)) {
      throw new EvaluationError(`era esperado "${value}", mas encontrei "${peek().value}".`);
    }
    cursor += 1;
  };

  /**
   * expression := term (('+' | '-') term)*
   *
   * @returns {number}
   */
  const parseExpression = () => {
    let value = parseTerm();
    while (tokens[cursor] && peek().type === 'operator' && (isOperator('+') || isOperator('-'))) {
      const operator = peek().value;
      cursor += 1;
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };

  /**
   * term := unary (('*' | '/' | '%') unary)*
   *
   * @returns {number}
   */
  const parseTerm = () => {
    let value = parseUnary();
    while (tokens[cursor] && peek().type === 'operator' && ['*', '/', '%'].includes(peek().value)) {
      const operator = peek().value;
      cursor += 1;
      const right = parseUnary();
      if (operator === '*') {
        value *= right;
      } else if (operator === '/') {
        if (right === 0) {
          throw new EvaluationError('Divisão por zero.');
        }
        value /= right;
      } else {
        if (right === 0) {
          throw new EvaluationError('Módulo por zero.');
        }
        value %= right;
      }
    }
    return value;
  };

  /**
   * unary := ('+' | '-') unary | power
   *
   * @returns {number}
   */
  const parseUnary = () => {
    if (tokens[cursor] && peek().type === 'operator' && (isOperator('+') || isOperator('-'))) {
      const operator = peek().value;
      cursor += 1;
      const value = parseUnary();
      return operator === '-' ? -value : value;
    }
    return parsePower();
  };

  /**
   * power := primary ('^' unary)?  // associativa à direita
   *
   * @returns {number}
   */
  const parsePower = () => {
    const base = parsePrimary();
    if (tokens[cursor] && isOperator('^')) {
      cursor += 1;
      const exponent = parseUnary();
      return base ** exponent;
    }
    return base;
  };

  /**
   * primary := number | '(' expression ')'
   *
   * @returns {number}
   */
  const parsePrimary = () => {
    const token = peek();

    if (token.type === 'number') {
      cursor += 1;
      return token.value;
    }

    if (token.type === 'operator' && token.value === '(') {
      cursor += 1;
      const value = parseExpression();
      consumeOperator(')');
      return value;
    }

    throw new EvaluationError(`era esperado um número ou "(", mas encontrei "${token.value}".`);
  };

  const value = parseExpression();

  if (cursor < tokens.length) {
    const leftover = tokens[cursor];
    const text = leftover.type === 'number' ? String(leftover.value) : leftover.value;
    throw new EvaluationError(`símbolo inesperado "${text}".`);
  }

  if (!Number.isFinite(value)) {
    throw new EvaluationError('resultado fora do intervalo suportado.');
  }

  return value;
}

/**
 * Formata o valor numérico tal como é apresentado no terminal.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new EvaluationError('resultado fora do intervalo suportado.');
  }
  const rounded = Number(value.toPrecision(12));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}
