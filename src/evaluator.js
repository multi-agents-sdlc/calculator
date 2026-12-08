/**
 * Avaliação de expressões aritméticas da sessão interativa.
 *
 * Suporta `+`, `-`, `*`, `/`, parênteses, decimais e sinal unário.
 * Qualquer falha é devolvida como resultado (`ok: false`) para que a camada de
 * sessão possa mostrar a mensagem de erro sem registar nada no histórico.
 */

/** Mensagem para expressões sintaticamente inválidas. */
export const INVALID_EXPRESSION_MESSAGE = 'Erro: expressão inválida.';

/** Mensagem para divisão por zero. */
export const DIVISION_BY_ZERO_MESSAGE = 'Erro: divisão por zero.';

/** Mensagem para resultados não representáveis (overflow). */
export const OUT_OF_RANGE_MESSAGE = 'Erro: resultado fora do intervalo suportado.';

/**
 * @typedef {{ type: 'number', value: number }
 *   | { type: 'operator', value: '+' | '-' | '*' | '/' }
 *   | { type: 'paren', value: '(' | ')' }} Token
 */

/**
 * @param {string} expression
 * @returns {Token[]}
 */
function tokenize(expression) {
  /** @type {Token[]} */
  const tokens = [];
  let index = 0;

  while (index < expression.length) {
    const char = expression[index];

    if (char === ' ' || char === '\t') {
      index += 1;
      continue;
    }

    if (char === '+' || char === '-' || char === '*' || char === '/') {
      tokens.push({ type: 'operator', value: char });
      index += 1;
      continue;
    }

    if (char === '(' || char === ')') {
      tokens.push({ type: 'paren', value: char });
      index += 1;
      continue;
    }

    if (char >= '0' && char <= '9') {
      const start = index;
      while (index < expression.length && expression[index] >= '0' && expression[index] <= '9') {
        index += 1;
      }
      if (expression[index] === '.') {
        index += 1;
        const decimalsStart = index;
        while (index < expression.length && expression[index] >= '0' && expression[index] <= '9') {
          index += 1;
        }
        if (index === decimalsStart) {
          throw new ExpressionError(INVALID_EXPRESSION_MESSAGE);
        }
      }
      tokens.push({ type: 'number', value: Number.parseFloat(expression.slice(start, index)) });
      continue;
    }

    throw new ExpressionError(INVALID_EXPRESSION_MESSAGE);
  }

  return tokens;
}

class ExpressionError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'ExpressionError';
  }
}

/**
 * Formata o resultado numérico como o texto devolvido ao utilizador.
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (!Number.isFinite(value)) {
    return String(value);
  }
  if (Number.isInteger(value)) {
    return String(value);
  }
  return String(Number(value.toPrecision(12)));
}

/**
 * Avalia uma expressão aritmética.
 *
 * @param {string} expression
 * @returns {{ ok: true, value: number, text: string } | { ok: false, message: string }}
 */
export function evaluate(expression) {
  try {
    const tokens = tokenize(String(expression));
    if (tokens.length === 0) {
      return { ok: false, message: INVALID_EXPRESSION_MESSAGE };
    }

    let cursor = 0;

    /** @returns {Token | undefined} */
    const peek = () => tokens[cursor];

    /** @returns {Token} */
    const consume = () => {
      const token = tokens[cursor];
      if (!token) {
        throw new ExpressionError(INVALID_EXPRESSION_MESSAGE);
      }
      cursor += 1;
      return token;
    };

    /** @type {() => number} */
    const parseExpression = () => {
      let value = parseTerm();
      for (;;) {
        const token = peek();
        if (token && token.type === 'operator' && (token.value === '+' || token.value === '-')) {
          consume();
          const right = parseTerm();
          value = token.value === '+' ? value + right : value - right;
          continue;
        }
        return value;
      }
    };

    /** @type {() => number} */
    const parseTerm = () => {
      let value = parseFactor();
      for (;;) {
        const token = peek();
        if (token && token.type === 'operator' && (token.value === '*' || token.value === '/')) {
          consume();
          const right = parseFactor();
          if (token.value === '/') {
            if (right === 0) {
              throw new ExpressionError(DIVISION_BY_ZERO_MESSAGE);
            }
            value /= right;
          } else {
            value *= right;
          }
          continue;
        }
        return value;
      }
    };

    /** @type {() => number} */
    const parseFactor = () => {
      const token = peek();
      if (!token) {
        throw new ExpressionError(INVALID_EXPRESSION_MESSAGE);
      }
      if (token.type === 'operator' && (token.value === '+' || token.value === '-')) {
        consume();
        const operand = parseFactor();
        return token.value === '-' ? -operand : operand;
      }
      if (token.type === 'number') {
        consume();
        return token.value;
      }
      if (token.type === 'paren' && token.value === '(') {
        consume();
        const value = parseExpression();
        const closing = consume();
        if (closing.type !== 'paren' || closing.value !== ')') {
          throw new ExpressionError(INVALID_EXPRESSION_MESSAGE);
        }
        return value;
      }
      throw new ExpressionError(INVALID_EXPRESSION_MESSAGE);
    };

    const value = parseExpression();
    if (cursor !== tokens.length) {
      throw new ExpressionError(INVALID_EXPRESSION_MESSAGE);
    }
    if (!Number.isFinite(value)) {
      return { ok: false, message: OUT_OF_RANGE_MESSAGE };
    }

    return { ok: true, value, text: formatNumber(value) };
  } catch (error) {
    if (error instanceof ExpressionError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: INVALID_EXPRESSION_MESSAGE };
  }
}
