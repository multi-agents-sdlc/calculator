import { ERROR_CODES, failure, success } from './errors.js';
import { SUPPORTED_OPERATORS } from './operations.js';

/**
 * Aceita inteiros, decimais e negativos, sempre com `.` como separador
 * decimal (`2`, `-5`, `7.5`, `.5`). Separadores de milhares, virgula
 * decimal e notacao cientifica sao rejeitados para o formato ser previsivel.
 */
const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

const EXPECTED_TOKEN_COUNT = 3;

/**
 * Converte uma linha introduzida pelo utilizador no formato
 * `<numero> <operador> <numero>` numa expressao estruturada.
 *
 * @param {string} input
 * @returns {{ ok: true, value: { left: number, operator: string, right: number } } | { ok: false, error: { code: string } }}
 */
export function parseExpression(input) {
  if (typeof input !== 'string') {
    return failure(ERROR_CODES.INVALID_FORMAT);
  }

  const tokens = input.trim().split(/\s+/).filter((token) => token !== '');

  if (tokens.length !== EXPECTED_TOKEN_COUNT) {
    return failure(ERROR_CODES.INVALID_FORMAT);
  }

  const [leftToken, operator, rightToken] = tokens;

  if (!SUPPORTED_OPERATORS.includes(operator)) {
    return failure(ERROR_CODES.UNKNOWN_OPERATOR);
  }

  if (!NUMBER_PATTERN.test(leftToken) || !NUMBER_PATTERN.test(rightToken)) {
    return failure(ERROR_CODES.INVALID_NUMBER);
  }

  const left = Number(leftToken);
  const right = Number(rightToken);

  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return failure(ERROR_CODES.INVALID_NUMBER);
  }

  return success({ left, operator, right });
}
