/**
 * Avaliação de expressões aritméticas (tokenizer -> shunting-yard -> RPN).
 *
 * Módulo puro, sem DOM nem persistência, para poder ser testado isoladamente
 * e reutilizado pela UI e pelo histórico.
 */

export const MAX_EXPRESSION_LENGTH = 200;

export class ExpressionError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ExpressionError';
    this.code = code;
  }
}

const BINARY_OPERATORS = {
  '+': { precedence: 1, apply: (left, right) => left + right },
  '-': { precedence: 1, apply: (left, right) => left - right },
  '*': { precedence: 2, apply: (left, right) => left * right },
  '/': {
    precedence: 2,
    apply: (left, right) => {
      if (right === 0) {
        throw new ExpressionError('DIVISION_BY_ZERO', 'Não é possível dividir por zero.');
      }
      return left / right;
    },
  },
};

const UNARY_PRECEDENCE = 3;
const NUMBER_LITERAL = /^(?:\d+(?:\.\d*)?|\.\d+)$/;
const OPERATOR_ALIASES = {
  x: '*',
  X: '*',
  '×': '*',
  '÷': '/',
  '−': '-',
  '–': '-',
};

const isDigit = (char) => char >= '0' && char <= '9';
const isWhitespace = (char) => char === ' ' || char === '\t' || char === '\n' || char === '\r';

function syntaxError(message) {
  return new ExpressionError('SYNTAX_INVALID', message);
}

function tokenize(expression) {
  const tokens = [];
  let index = 0;

  while (index < expression.length) {
    const char = expression[index];

    if (isWhitespace(char)) {
      index += 1;
      continue;
    }

    if (isDigit(char) || char === '.') {
      let literal = '';
      while (index < expression.length && (isDigit(expression[index]) || expression[index] === '.')) {
        literal += expression[index];
        index += 1;
      }
      if (!NUMBER_LITERAL.test(literal)) {
        throw syntaxError(`Número inválido: ${literal}.`);
      }
      tokens.push({ type: 'number', value: Number(literal) });
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(OPERATOR_ALIASES, char)) {
      tokens.push({ type: 'operator', value: OPERATOR_ALIASES[char] });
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

    throw syntaxError(`Caractere não suportado: ${char}.`);
  }

  return tokens;
}

function toRpn(tokens) {
  const output = [];
  const stack = [];
  let expectOperand = true;

  for (const token of tokens) {
    if (token.type === 'number') {
      if (!expectOperand) {
        throw syntaxError('Falta um operador entre os valores.');
      }
      output.push(token);
      expectOperand = false;
      continue;
    }

    if (token.type === 'paren' && token.value === '(') {
      if (!expectOperand) {
        throw syntaxError('Falta um operador antes do parêntese.');
      }
      stack.push(token);
      continue;
    }

    if (token.type === 'paren') {
      if (expectOperand) {
        throw syntaxError('Parêntese fechado sem valor.');
      }
      let opened = false;
      while (stack.length > 0) {
        const top = stack.pop();
        if (top.type === 'paren' && top.value === '(') {
          opened = true;
          break;
        }
        output.push(top);
      }
      if (!opened) {
        throw syntaxError('Parêntese não aberto.');
      }
      expectOperand = false;
      continue;
    }

    // Operador: unário quando ainda se espera um operando, binário caso contrário.
    if (expectOperand) {
      if (token.value === '-') {
        stack.push({ type: 'unary', value: '-' });
        continue;
      }
      throw syntaxError(`Operador ${token.value} em posição inválida.`);
    }

    const currentPrecedence = BINARY_OPERATORS[token.value].precedence;
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      if (top.type === 'paren') {
        break;
      }
      const topPrecedence = top.type === 'unary' ? UNARY_PRECEDENCE : BINARY_OPERATORS[top.value].precedence;
      if (topPrecedence < currentPrecedence) {
        break;
      }
      output.push(stack.pop());
    }
    stack.push(token);
    expectOperand = true;
  }

  if (expectOperand && tokens.length > 0) {
    throw syntaxError('Expressão incompleta.');
  }

  while (stack.length > 0) {
    const top = stack.pop();
    if (top.type === 'paren') {
      throw syntaxError('Parêntese não fechado.');
    }
    output.push(top);
  }

  return output;
}

function evaluateRpn(rpn) {
  const stack = [];

  for (const token of rpn) {
    if (token.type === 'number') {
      stack.push(token.value);
      continue;
    }

    if (token.type === 'unary') {
      if (stack.length < 1) {
        throw syntaxError('Expressão incompleta.');
      }
      stack.push(-stack.pop());
      continue;
    }

    if (stack.length < 2) {
      throw syntaxError('Expressão incompleta.');
    }
    const right = stack.pop();
    const left = stack.pop();
    stack.push(BINARY_OPERATORS[token.value].apply(left, right));
  }

  if (stack.length !== 1) {
    throw syntaxError('Expressão incompleta.');
  }

  const [value] = stack;
  if (!Number.isFinite(value)) {
    throw new ExpressionError('RESULT_OUT_OF_RANGE', 'O resultado não é um número finito.');
  }
  return value;
}

/**
 * Avalia uma expressão aritmética e devolve o valor numérico.
 * @param {string} expression
 * @returns {number}
 */
export function evaluate(expression) {
  if (typeof expression !== 'string') {
    throw new ExpressionError('EXPRESSION_INVALID', 'A expressão deve ser texto.');
  }

  const trimmed = expression.trim();
  if (trimmed === '') {
    throw new ExpressionError('EXPRESSION_EMPTY', 'Introduz uma expressão para calcular.');
  }
  if (trimmed.length > MAX_EXPRESSION_LENGTH) {
    throw new ExpressionError(
      'EXPRESSION_TOO_LONG',
      `A expressão não pode exceder ${MAX_EXPRESSION_LENGTH} caracteres.`,
    );
  }

  return evaluateRpn(toRpn(tokenize(trimmed)));
}

/**
 * Formata o resultado removendo ruído de vírgula flutuante (0.30000000000000004 -> 0.3).
 * @param {number} value
 * @returns {string}
 */
export function formatResult(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ExpressionError('RESULT_OUT_OF_RANGE', 'O resultado não é um número finito.');
  }
  const rounded = Number.parseFloat(value.toPrecision(12));
  return String(rounded === 0 ? 0 : rounded);
}
