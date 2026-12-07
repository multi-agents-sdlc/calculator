import { ValidationError } from './errors.js';

export const MAX_EXPRESSION_LENGTH = 120;
export const MAX_RESULT_ABSOLUTE = 1e15;
const RESULT_DECIMALS = 10;
const ALLOWED_OPERATORS = '+-*/%()';
const DIGIT = /[0-9]/;

/**
 * Avalia uma expressão aritmética simples sem recorrer a `eval`.
 *
 * Gramática suportada:
 *   expression := term (('+' | '-') term)*
 *   term       := unary (('*' | '/' | '%') unary)*
 *   unary      := ('+' | '-') unary | primary
 *   primary    := number | '(' expression ')'
 *
 * @param {string} rawExpression
 * @returns {number} resultado normalizado
 */
export function evaluateExpression(rawExpression) {
  if (typeof rawExpression !== 'string') {
    throw new ValidationError('expression_required', 'A expressão é obrigatória.');
  }

  const expression = rawExpression.trim();

  if (expression.length === 0) {
    throw new ValidationError('empty_expression', 'Escreve uma expressão para calcular.');
  }

  if (expression.length > MAX_EXPRESSION_LENGTH) {
    throw new ValidationError(
      'expression_too_long',
      `A expressão não pode exceder ${MAX_EXPRESSION_LENGTH} caracteres.`,
    );
  }

  const tokens = tokenize(expression);
  return normalizeResult(parseTokens(tokens));
}

/**
 * @param {string} expression
 * @returns {Array<{ type: string, value: number | string }>}
 */
function tokenize(expression) {
  /** @type {Array<{ type: string, value: number | string }>} */
  const tokens = [];
  let index = 0;

  while (index < expression.length) {
    const character = expression[index];

    if (character === ' ') {
      index += 1;
      continue;
    }

    if (DIGIT.test(character) || character === '.') {
      let literal = '';
      let hasDot = false;

      while (index < expression.length) {
        const current = expression[index];

        if (DIGIT.test(current)) {
          literal += current;
          index += 1;
          continue;
        }

        if (current === '.' && !hasDot) {
          hasDot = true;
          literal += current;
          index += 1;
          continue;
        }

        break;
      }

      const value = Number(literal);

      if (literal === '.' || !Number.isFinite(value)) {
        throw new ValidationError('invalid_number', `Número inválido: "${literal}".`);
      }

      tokens.push({ type: 'number', value });
      continue;
    }

    if (ALLOWED_OPERATORS.includes(character)) {
      tokens.push({ type: character, value: character });
      index += 1;
      continue;
    }

    throw new ValidationError('unsupported_character', `Caractere não suportado: "${character}".`);
  }

  if (tokens.length === 0) {
    throw new ValidationError('empty_expression', 'Escreve uma expressão para calcular.');
  }

  return tokens;
}

/**
 * @param {Array<{ type: string, value: number | string }>} tokens
 * @returns {number}
 */
function parseTokens(tokens) {
  let position = 0;

  const peek = () => tokens[position] ?? null;

  /** @param {string} type */
  const consume = (type) => {
    const token = peek();

    if (!token || token.type !== type) {
      throw new ValidationError('unexpected_token', `Esperado "${type}".`);
    }

    position += 1;
    return token;
  };

  const parseExpression = () => {
    let value = parseTerm();
    let token = peek();

    while (token && (token.type === '+' || token.type === '-')) {
      const operator = String(tokens[position].type);
      position += 1;
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
      token = peek();
    }

    return value;
  };

  const parseTerm = () => {
    let value = parseUnary();
    let token = peek();

    while (token && (token.type === '*' || token.type === '/' || token.type === '%')) {
      const operator = String(tokens[position].type);
      position += 1;
      const right = parseUnary();

      if ((operator === '/' || operator === '%') && right === 0) {
        throw new ValidationError(
          operator === '/' ? 'division_by_zero' : 'modulo_by_zero',
          'Não é possível dividir por zero.',
        );
      }

      if (operator === '*') value *= right;
      else if (operator === '/') value /= right;
      else value %= right;

      token = peek();
    }

    return value;
  };

  const parseUnary = () => {
    const token = peek();

    if (token && (token.type === '+' || token.type === '-')) {
      position += 1;
      const value = parseUnary();
      return token.type === '-' ? -value : value;
    }

    return parsePrimary();
  };

  const parsePrimary = () => {
    const token = peek();

    if (!token) {
      throw new ValidationError('unexpected_end', 'Expressão incompleta.');
    }

    if (token.type === 'number') {
      position += 1;
      return /** @type {number} */ (token.value);
    }

    if (token.type === '(') {
      position += 1;
      const value = parseExpression();
      consume(')');
      return value;
    }

    throw new ValidationError('unexpected_token', `Token inesperado: "${token.value}".`);
  };

  const result = parseExpression();

  if (position !== tokens.length) {
    throw new ValidationError(
      'unexpected_token',
      `Token inesperado: "${tokens[position].value}".`,
    );
  }

  return result;
}

/**
 * Remove ruído de vírgula flutuante e protege o domínio de resultados
 * não representáveis.
 *
 * @param {number} value
 * @returns {number}
 */
function normalizeResult(value) {
  const rounded = Number(value.toFixed(RESULT_DECIMALS));
  const normalized = Object.is(rounded, -0) ? 0 : rounded;

  if (!Number.isFinite(normalized) || Math.abs(normalized) > MAX_RESULT_ABSOLUTE) {
    throw new ValidationError(
      'result_out_of_range',
      'O resultado excede o intervalo suportado pela calculadora.',
    );
  }

  return normalized;
}

/**
 * Cria a entidade imutável de um cálculo. Não gera id nem timestamp: essas
 * dependências são injetadas pelo serviço de aplicação.
 *
 * @param {{
 *   id: string,
 *   userId: string,
 *   expression: string,
 *   result: number,
 *   createdAt: string,
 * }} input
 * @returns {Readonly<{ id: string, userId: string, expression: string, result: number, createdAt: string }>}
 */
export function createCalculation({ id, userId, expression, result, createdAt }) {
  if (typeof id !== 'string' || id.length === 0) {
    throw new ValidationError('invalid_calculation_id', 'O cálculo precisa de um identificador.');
  }

  if (typeof userId !== 'string' || userId.length === 0) {
    throw new ValidationError('invalid_user_id', 'O cálculo precisa de um utilizador.');
  }

  if (!Number.isFinite(result)) {
    throw new ValidationError('invalid_result', 'O resultado do cálculo é inválido.');
  }

  if (typeof createdAt !== 'string' || Number.isNaN(Date.parse(createdAt))) {
    throw new ValidationError('invalid_timestamp', 'O cálculo precisa de um timestamp válido.');
  }

  return Object.freeze({
    id,
    userId,
    expression: expression.trim(),
    result,
    createdAt,
  });
}
