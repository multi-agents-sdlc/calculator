/**
 * Lógica de cálculo. Recebe valores já validados, mas continua a proteger os
 * seus invariantes (operador do catálogo e divisor diferente de zero) para que
 * nenhuma camada consiga produzir resultados indefinidos.
 */

import { findOperator, operatorInvalidMessage } from './catalog.js';
import { ERROR_CODES, ValidationError } from './errors.js';

/** Casas decimais usadas apenas na apresentação, para remover ruído binário. */
const DISPLAY_DECIMALS = 10;

/**
 * @param {number} left
 * @param {string} operator símbolo do catálogo
 * @param {number} right
 * @returns {number}
 */
export function calculate(left, operator, right) {
  const definition = findOperator(operator);

  if (!definition) {
    throw new ValidationError(ERROR_CODES.OPERATOR_INVALID, operatorInvalidMessage(operator));
  }

  const value = definition.apply(left, right);

  if (!Number.isFinite(value)) {
    throw new ValidationError(
      ERROR_CODES.RESULT_NOT_REPRESENTABLE,
      'O resultado do cálculo não é representável. Tenta valores mais pequenos.',
    );
  }

  return value;
}

/**
 * Formata o resultado para apresentação sem alterar o valor calculado.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatResult(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }

  if (Number.isInteger(value)) {
    return String(value);
  }

  return String(Number(value.toFixed(DISPLAY_DECIMALS)));
}
