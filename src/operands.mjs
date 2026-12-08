import { ERROR_CODES, FIELDS, MESSAGES } from './error-catalog.mjs';
import { fail } from './errors.mjs';

/**
 * Formatos numéricos aceites: inteiros, decimais e decimais sem parte inteira,
 * com sinal opcional. O separador decimal é o ponto (`.`), decisão alinhada com
 * o catálogo de mensagens, que indica explicitamente esse formato.
 */
const NUMERIC_PATTERN = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;

/**
 * @param {'first' | 'second'} position
 * @returns {string}
 */
function fieldFor(position) {
  return position === 'second' ? FIELDS.SECOND_OPERAND : FIELDS.FIRST_OPERAND;
}

/**
 * Indica se um valor textual tem formato numérico aceite pela calculadora.
 *
 * @param {unknown} rawValue
 * @returns {boolean}
 */
export function isNumericInput(rawValue) {
  if (typeof rawValue === 'number') {
    return Number.isFinite(rawValue);
  }

  if (typeof rawValue !== 'string') {
    return false;
  }

  const value = rawValue.trim();
  return value !== '' && NUMERIC_PATTERN.test(value);
}

/**
 * Valida e converte um operando introduzido pelo utilizador.
 *
 * Aceita inteiros e decimais, incluindo negativos (`-3.5`, `+2`, `.5`).
 * Rejeita texto, símbolos, espaço em branco isolado e campo vazio, sempre com
 * a mensagem amigável do catálogo (nunca lançando para fora do domínio).
 *
 * @param {unknown} rawValue valor tal como chega da interface
 * @param {'first' | 'second'} position posição do operando no formulário
 * @returns {number} operando convertido
 */
export function parseOperand(rawValue, position) {
  if (typeof rawValue === 'number') {
    if (Number.isFinite(rawValue)) {
      return rawValue;
    }

    fail(ERROR_CODES.INVALID_OPERAND, MESSAGES.invalidOperand(position), {
      field: fieldFor(position),
    });
  }

  if (typeof rawValue !== 'string') {
    fail(ERROR_CODES.INVALID_OPERAND, MESSAGES.invalidOperand(position), {
      field: fieldFor(position),
    });
  }

  const value = rawValue.trim();

  if (value === '' || !NUMERIC_PATTERN.test(value)) {
    fail(ERROR_CODES.INVALID_OPERAND, MESSAGES.invalidOperand(position), {
      field: fieldFor(position),
    });
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    fail(ERROR_CODES.INVALID_OPERAND, MESSAGES.invalidOperand(position), {
      field: fieldFor(position),
    });
  }

  return parsed;
}
