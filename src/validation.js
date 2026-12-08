/**
 * Validação da entrada do utilizador.
 *
 * Toda a entrada externa é tratada como não confiável: normalizamos apenas
 * espaços em branco à volta e comparamos o operador com o catálogo. Não existem
 * aliases nem interpretação parcial (ex.: "x" NÃO passa a "*").
 */

import {
  sanitizeForMessage,
  findOperator,
  operatorInvalidMessage,
  operatorRequiredMessage,
} from './catalog.js';
import { ERROR_CODES, ValidationError } from './errors.js';

/**
 * Apenas números decimais simples (com sinal e expoente opcional). Rejeita
 * formatos ambíguos como "0x10", "1,5" ou texto livre.
 */
const NUMERIC_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

export const OPERAND_LABELS = Object.freeze({
  left: 'primeiro valor',
  right: 'segundo valor',
});

/**
 * Converte um valor cru num número, com mensagens amigáveis.
 *
 * @param {unknown} rawValue
 * @param {string} [label] rótulo do campo usado na mensagem
 * @returns {number}
 */
export function parseOperand(rawValue, label = 'valor') {
  const raw = typeof rawValue === 'string' ? rawValue : rawValue == null ? '' : String(rawValue);
  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    throw new ValidationError(
      ERROR_CODES.OPERAND_REQUIRED,
      `O ${label} é obrigatório. Introduz um valor numérico.`,
    );
  }

  if (!NUMERIC_PATTERN.test(trimmed)) {
    throw new ValidationError(
      ERROR_CODES.OPERAND_NOT_NUMERIC,
      `O ${label} deve ser numérico. Recebido: "${sanitizeForMessage(trimmed)}".`,
    );
  }

  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    throw new ValidationError(
      ERROR_CODES.OPERAND_NOT_NUMERIC,
      `O ${label} deve ser numérico. Recebido: "${sanitizeForMessage(trimmed)}".`,
    );
  }

  return value;
}

/**
 * Valida o operador contra o catálogo fechado.
 *
 * @param {unknown} rawOperator
 * @returns {string} símbolo canónico do catálogo
 */
export function validateOperator(rawOperator) {
  const raw =
    typeof rawOperator === 'string' ? rawOperator : rawOperator == null ? '' : String(rawOperator);
  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    throw new ValidationError(ERROR_CODES.OPERATOR_REQUIRED, operatorRequiredMessage());
  }

  const operator = findOperator(trimmed);
  if (!operator) {
    throw new ValidationError(ERROR_CODES.OPERATOR_INVALID, operatorInvalidMessage(trimmed));
  }

  return operator.symbol;
}

/**
 * Valida o conjunto completo de entrada de um cálculo.
 *
 * @param {{ left?: unknown, operator?: unknown, right?: unknown }} [input]
 * @returns {{ left: number, operator: string, right: number }}
 */
export function validateCalculationInput(input = {}) {
  const source = input ?? {};
  const left = parseOperand(source.left, OPERAND_LABELS.left);
  const operator = validateOperator(source.operator);
  const right = parseOperand(source.right, OPERAND_LABELS.right);

  return { left, operator, right };
}
