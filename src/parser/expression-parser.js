import { ErrorCode } from '../domain/errors.js';
import { fail, ok } from '../domain/result.js';
import { KNOWN_OPERATORS } from '../domain/operations.js';

/**
 * Analisador da linha introduzida pelo utilizador.
 *
 * Aceita espaços variáveis e sinais negativos nos dois operandos:
 *   "2 + 3", "2+3", "  2   +   3 ", "-5 + 2", "6 * -7", "7.5 / 2", "1,5 + 2"
 *
 * Nunca lança: devolve `{ ok: true, value }` com a expressão já tipada ou
 * `{ ok: false, error }` com um código de domínio.
 */

/** Literal numérico: dígitos, separador decimal `.` ou `,` e sinal opcional. */
const OPERAND_SOURCE = '[+-]?\\d+(?:[.,]\\d+)?';

/** Expressão completa, com espaços opcionais entre operandos e operador. */
const EXPRESSION_PATTERN = new RegExp(
  `^(${OPERAND_SOURCE})\\s*([+\\-*/])\\s*(${OPERAND_SOURCE})$`,
);

/** Literal numérico isolado. */
const NUMERIC_LITERAL_PATTERN = new RegExp(`^${OPERAND_SOURCE}$`);

/** Símbolo que não pertence ao alfabeto do formato esperado (ex.: `^`, `%`). */
const UNKNOWN_SYMBOL_PATTERN = /[^\d.,\s+\-*/]/;

/**
 * @param {string} rawInput
 * @returns {{ ok: true, value: { leftOperand: number, operator: string, rightOperand: number } }
 *   | { ok: false, error: import('../domain/errors.js').CalculatorError }}
 */
export function parseExpression(rawInput) {
  const input = typeof rawInput === 'string' ? rawInput.trim() : '';

  if (input === '') {
    return fail(ErrorCode.MISSING_OPERANDS, { input });
  }

  const match = EXPRESSION_PATTERN.exec(input);
  if (!match) {
    return fail(diagnoseInvalidInput(input), { input });
  }

  const [, leftLiteral, operator, rightLiteral] = match;
  return ok({
    leftOperand: parseOperand(leftLiteral),
    operator,
    rightOperand: parseOperand(rightLiteral),
  });
}

/**
 * Converte um literal numérico em número, normalizando `,` para `.`.
 *
 * @param {string} literal
 * @returns {number}
 */
export function parseOperand(literal) {
  return Number(literal.replace(',', '.'));
}

/**
 * Classifica uma entrada inválida num código de domínio estável.
 *
 * @param {string} input Entrada já trimada.
 * @returns {string}
 */
function diagnoseInvalidInput(input) {
  const tokens = input.split(/\s+/).filter(Boolean);

  if (tokens.length === 3) {
    const [left, operator, right] = tokens;
    if (!KNOWN_OPERATORS.includes(operator)) {
      return ErrorCode.UNKNOWN_OPERATOR;
    }
    if (!NUMERIC_LITERAL_PATTERN.test(left) || !NUMERIC_LITERAL_PATTERN.test(right)) {
      return ErrorCode.NOT_A_NUMBER;
    }
    return ErrorCode.INVALID_FORMAT;
  }

  if (UNKNOWN_SYMBOL_PATTERN.test(input)) {
    return ErrorCode.UNKNOWN_OPERATOR;
  }

  if (!/\d/.test(input)) {
    return ErrorCode.NOT_A_NUMBER;
  }

  if (tokens.length < 3) {
    return ErrorCode.MISSING_OPERANDS;
  }

  return ErrorCode.INVALID_FORMAT;
}
