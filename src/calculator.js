/**
 * Motor de cálculo puro (sem DOM e sem armazenamento).
 *
 * Responsabilidades:
 *  - tokenizar e avaliar expressões aritméticas (+ - × ÷ e parênteses);
 *  - validar entrada inválida com erros explícitos (nunca usar `eval`);
 *  - formatar resultados de forma estável para apresentação e histórico.
 */

export const MAX_SIGNIFICANT_DIGITS = 12;

/** Erro de domínio: entrada inválida ou operação impossível. */
export class CalculatorError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CalculatorError';
  }
}

const OPERATOR_ALIASES = new Map([
  ['+', '+'],
  ['-', '-'],
  ['−', '-'],
  ['*', '×'],
  ['x', '×'],
  ['×', '×'],
  ['/', '÷'],
  ['÷', '÷'],
]);

/**
 * Converte a expressão numérica em tokens tipados.
 * @param {string} input
 * @returns {Array<{type: 'number'|'operator'|'lparen'|'rparen', value: number|string}>}
 */
export function tokenize(input) {
  if (typeof input !== 'string') {
    throw new CalculatorError('Expressão inválida');
  }

  const tokens = [];
  let index = 0;

  while (index < input.length) {
    const char = input[index];

    if (char === ' ') {
      index += 1;
      continue;
    }

    if (char >= '0' && char <= '9') {
      let literal = '';
      let dots = 0;
      while (index < input.length && ((input[index] >= '0' && input[index] <= '9') || input[index] === '.')) {
        if (input[index] === '.') {
          dots += 1;
          if (dots > 1) {
            throw new CalculatorError('Número com mais de um separador decimal');
          }
        }
        literal += input[index];
        index += 1;
      }
      // "1." é aceite como 1 (o separador fica pendente enquanto o utilizador digita).
      const normalized = literal.endsWith('.') ? literal.slice(0, -1) : literal;
      if (normalized === '') {
        throw new CalculatorError('Número incompleto');
      }
      tokens.push({ type: 'number', value: Number(normalized) });
      continue;
    }

    const operator = OPERATOR_ALIASES.get(char);
    if (operator) {
      tokens.push({ type: 'operator', value: operator });
      index += 1;
      continue;
    }

    if (char === '(') {
      tokens.push({ type: 'lparen', value: char });
      index += 1;
      continue;
    }

    if (char === ')') {
      tokens.push({ type: 'rparen', value: char });
      index += 1;
      continue;
    }

    throw new CalculatorError(`Carácter inválido: ${char}`);
  }

  if (tokens.length === 0) {
    throw new CalculatorError('Expressão vazia');
  }

  return tokens;
}

function createParser(tokens) {
  let position = 0;

  const peek = () => tokens[position];
  const advance = () => tokens[position++];

  function parseExpression() {
    let value = parseTerm();

    while (peek() && peek().type === 'operator' && (peek().value === '+' || peek().value === '-')) {
      const operator = advance().value;
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }

    return value;
  }

  function parseTerm() {
    let value = parseFactor();

    while (peek() && peek().type === 'operator' && (peek().value === '×' || peek().value === '÷')) {
      const operator = advance().value;
      const right = parseFactor();
      if (operator === '÷') {
        if (right === 0) {
          throw new CalculatorError('Não é possível dividir por zero');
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
      throw new CalculatorError('Expressão incompleta');
    }

    if (token.type === 'operator' && (token.value === '-' || token.value === '+')) {
      advance();
      const value = parseFactor();
      return token.value === '-' ? -value : value;
    }

    if (token.type === 'number') {
      advance();
      return token.value;
    }

    if (token.type === 'lparen') {
      advance();
      const value = parseExpression();
      const closing = peek();
      if (!closing || closing.type !== 'rparen') {
        throw new CalculatorError('Parêntese não fechado');
      }
      advance();
      return value;
    }

    throw new CalculatorError(`Símbolo inesperado: ${token.value}`);
  }

  return {
    parseExpression,
    hasRemainingTokens: () => position < tokens.length,
    remainingToken: () => peek(),
  };
}

/**
 * Avalia uma expressão e devolve o valor numérico.
 * @param {string} expression
 * @returns {number}
 */
export function evaluate(expression) {
  const tokens = tokenize(expression);
  const parser = createParser(tokens);
  const value = parser.parseExpression();

  if (parser.hasRemainingTokens()) {
    throw new CalculatorError(`Símbolo inesperado: ${parser.remainingToken().value}`);
  }

  if (!Number.isFinite(value)) {
    throw new CalculatorError('Resultado inválido');
  }

  return value;
}

/**
 * Formata um número para apresentação, evitando ruído de vírgula flutuante.
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new CalculatorError('Resultado inválido');
  }

  if (Number.isInteger(value) && Math.abs(value) < 1e21) {
    return String(value);
  }

  return String(Number.parseFloat(value.toPrecision(MAX_SIGNIFICANT_DIGITS)));
}

/**
 * Avalia a expressão e devolve um registo pronto a persistir/apresentar.
 * @param {string} expression
 * @returns {{expression: string, result: number, display: string}}
 */
export function calculate(expression) {
  if (typeof expression !== 'string' || expression.trim() === '') {
    throw new CalculatorError('Expressão vazia');
  }

  const normalized = expression.trim();
  const result = evaluate(normalized);

  return { expression: normalized, result, display: formatNumber(result) };
}
