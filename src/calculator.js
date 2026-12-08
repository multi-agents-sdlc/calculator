/**
 * Núcleo da calculadora: validação de entradas e execução das operações.
 *
 * Contrato: nenhuma função deste módulo lança exceções por causa de input
 * inválido. Devolve sempre um resultado discriminado:
 *   { ok: true, value: number }
 *   { ok: false, error: { code, message } }
 * onde `error.message` vem do catálogo (`src/errorCatalog.js`).
 */

import { ERROR_CATALOG, ERROR_CODES, SUPPORTED_OPERATORS } from './errorCatalog.js';

/** Aceita inteiros/decimais, com sinal e expoente opcional (após normalização da vírgula). */
const NUMERIC_PATTERN = /^[+-]?(\d+(\.\d+)?|\.\d+)([eE][+-]?\d+)?$/;

/**
 * Constrói um resultado de falha com mensagem amigável do catálogo.
 *
 * @param {string} code
 * @returns {{ ok: false, error: { code: string, message: string } }}
 */
function failure(code) {
  return { ok: false, error: { code, message: ERROR_CATALOG[code] } };
}

/**
 * Valida e converte um operando.
 *
 * Casos tratados: número válido (negativo, decimal, zero), texto não numérico
 * e campo vazio/ausente.
 *
 * @param {unknown} raw Valor tal como chega do formulário.
 * @returns {{ ok: true, value: number } | { ok: false, error: { code: string, message: string } }}
 */
export function validateOperand(raw) {
  if (raw === null || raw === undefined) {
    return failure(ERROR_CODES.OPERANDO_VAZIO);
  }

  if (typeof raw === 'number') {
    return Number.isFinite(raw)
      ? { ok: true, value: raw }
      : failure(ERROR_CODES.VALOR_NAO_NUMERICO);
  }

  if (typeof raw !== 'string') {
    return failure(ERROR_CODES.VALOR_NAO_NUMERICO);
  }

  const trimmed = raw.trim();
  if (trimmed === '') {
    return failure(ERROR_CODES.OPERANDO_VAZIO);
  }

  // Em pt-PT a vírgula é o separador decimal habitual: "1,5" é um número válido.
  const normalized = trimmed.replace(',', '.');

  if (!NUMERIC_PATTERN.test(normalized)) {
    return failure(ERROR_CODES.VALOR_NAO_NUMERICO);
  }

  const value = Number(normalized);
  if (!Number.isFinite(value)) {
    return failure(ERROR_CODES.VALOR_NAO_NUMERICO);
  }

  return { ok: true, value };
}

/**
 * Valida o operador contra a lista de operadores suportados.
 *
 * @param {unknown} raw
 * @returns {{ ok: true, value: string } | { ok: false, error: { code: string, message: string } }}
 */
export function validateOperator(raw) {
  if (raw === null || raw === undefined) {
    return failure(ERROR_CODES.OPERADOR_VAZIO);
  }

  if (typeof raw !== 'string') {
    return failure(ERROR_CODES.OPERADOR_INVALIDO);
  }

  const trimmed = raw.trim();
  if (trimmed === '') {
    return failure(ERROR_CODES.OPERADOR_VAZIO);
  }

  if (!SUPPORTED_OPERATORS.includes(trimmed)) {
    return failure(ERROR_CODES.OPERADOR_INVALIDO);
  }

  return { ok: true, value: trimmed };
}

/** Operações puras, indexadas pelo operador suportado. */
const OPERATIONS = Object.freeze({
  '+': (left, right) => left + right,
  '-': (left, right) => left - right,
  '*': (left, right) => left * right,
  '/': (left, right) => left / right,
});

/**
 * Valida operandos e operador e executa o cálculo pedido.
 *
 * @param {unknown} left Operando esquerdo (texto do formulário ou número).
 * @param {unknown} operator Operador ('+', '-', '*', '/').
 * @param {unknown} right Operando direito.
 * @returns {{ ok: true, value: number } | { ok: false, error: { code: string, message: string } }}
 */
export function calculate(left, operator, right) {
  const leftResult = validateOperand(left);
  if (!leftResult.ok) {
    return leftResult;
  }

  const operatorResult = validateOperator(operator);
  if (!operatorResult.ok) {
    return operatorResult;
  }

  const rightResult = validateOperand(right);
  if (!rightResult.ok) {
    return rightResult;
  }

  if (operatorResult.value === '/' && rightResult.value === 0) {
    return failure(ERROR_CODES.DIVISAO_POR_ZERO);
  }

  const value = OPERATIONS[operatorResult.value](leftResult.value, rightResult.value);

  if (!Number.isFinite(value)) {
    return failure(ERROR_CODES.RESULTADO_INVALIDO);
  }

  return { ok: true, value };
}
