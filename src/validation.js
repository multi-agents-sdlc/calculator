/**
 * Regras de validação de entrada da calculadora.
 *
 * Cada regra aqui implementada corresponde a uma entrada do catálogo em
 * `src/errors.js` (caso → condição objetiva → mensagem → código interno).
 * Este módulo não formata mensagens: apenas decide *qual* código se aplica.
 */

import { ERROR_CODES, InputError, SUPPORTED_OPERATORS } from "./errors.js";

/**
 * Rótulos dos operandos usados nas mensagens ao utilizador.
 * @type {Readonly<Record<"left" | "right", string>>}
 */
export const OPERAND_FIELDS = Object.freeze({
  left: "primeiro operando",
  right: "segundo operando",
});

/**
 * Decimal simples: sinal opcional, dígitos e no máximo um separador decimal.
 * Aceita "12", "-3.5", "+.5", "0,25" (vírgula convertida antes do teste).
 */
const NUMERIC_PATTERN = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;

/**
 * Converte um valor bruto do utilizador num número finito.
 * @param {unknown} raw
 * @returns {number | null} `null` quando o valor não é um decimal válido.
 */
export function parseNumericValue(raw) {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : null;
  }

  if (typeof raw !== "string") {
    return null;
  }

  const trimmed = raw.trim();
  const hasComma = trimmed.includes(",");
  const hasDot = trimmed.includes(".");

  // Ambiguidade de separadores (ex.: "1,234.5", "1.2,3") → entrada inválida.
  if (hasComma && hasDot) {
    return null;
  }

  const normalized = hasComma ? trimmed.replace(",", ".") : trimmed;

  if (!NUMERIC_PATTERN.test(normalized)) {
    return null;
  }

  const value = Number(normalized);

  return Number.isFinite(value) ? value : null;
}

/**
 * Indica se um valor bruto conta como "vazio" para efeitos de validação.
 * @param {unknown} raw
 * @returns {boolean}
 */
export function isEmptyInput(raw) {
  if (raw === null || raw === undefined) {
    return true;
  }

  return typeof raw === "string" && raw.trim().length === 0;
}

/**
 * Rótulo do campo a usar na mensagem, a partir da chave do operando.
 * @param {"left" | "right" | string | undefined} field
 * @returns {string}
 */
function labelForField(field) {
  return field === "right" ? OPERAND_FIELDS.right : OPERAND_FIELDS.left;
}

/**
 * Valida e converte um operando.
 * @param {unknown} raw
 * @param {{ field?: "left" | "right" }} [options]
 * @returns {number}
 * @throws {InputError} `E_OPERAND_EMPTY` | `E_OPERAND_NOT_NUMERIC`
 */
export function parseOperand(raw, options = {}) {
  const field = labelForField(options.field);

  if (isEmptyInput(raw)) {
    throw new InputError(ERROR_CODES.OPERAND_EMPTY, { field });
  }

  const value = parseNumericValue(raw);

  if (value === null) {
    throw new InputError(ERROR_CODES.OPERAND_NOT_NUMERIC, { field });
  }

  return value;
}

/**
 * Valida e devolve o operador.
 * @param {unknown} raw
 * @returns {string} Um dos operadores suportados.
 * @throws {InputError} `E_OPERATOR_EMPTY` | `E_OPERATOR_UNSUPPORTED`
 */
export function parseOperator(raw) {
  if (isEmptyInput(raw)) {
    throw new InputError(ERROR_CODES.OPERATOR_EMPTY);
  }

  const candidate = typeof raw === "string" ? raw.trim() : raw;

  if (typeof candidate !== "string" || !SUPPORTED_OPERATORS.includes(candidate)) {
    throw new InputError(ERROR_CODES.OPERATOR_UNSUPPORTED, {
      operator: String(candidate),
    });
  }

  return candidate;
}

/**
 * @typedef {Object} CalculationInput
 * @property {unknown} left
 * @property {unknown} operator
 * @property {unknown} right
 */

/**
 * @typedef {Object} ValidatedCalculation
 * @property {number} left
 * @property {string} operator
 * @property {number} right
 */

/**
 * Valida os três campos de uma submissão, pela ordem em que o utilizador os preenche:
 * primeiro operando → operador → segundo operando.
 * @param {CalculationInput} input
 * @returns {ValidatedCalculation}
 * @throws {InputError} Código do catálogo correspondente ao primeiro campo inválido.
 */
export function validateCalculationInput(input) {
  const source = input ?? /** @type {CalculationInput} */ ({});

  const left = parseOperand(source.left, { field: "left" });
  const operator = parseOperator(source.operator);
  const right = parseOperand(source.right, { field: "right" });

  return { left, operator, right };
}
