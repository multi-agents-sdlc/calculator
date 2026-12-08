import { decimalFromParts, type DecimalValue } from "./decimal";
import {
  operandEmptyError,
  operandInvalidFormatError,
  operandNotNumericError,
  type CalculationError,
  type OperandPosition,
} from "./errors";

/**
 * Limite defensivo de comprimento do operando. Evita entradas patológicas
 * (milhares de dígitos) na fronteira, antes de qualquer cálculo.
 */
export const MAX_OPERAND_LENGTH = 64;

/** Formato aceite: sinal opcional, dígitos inteiros e parte decimal opcional. */
const OPERAND_PATTERN = /^([+-]?)(\d+)(?:[.,](\d+))?$/;

/**
 * Caracteres que sugerem uma tentativa de número com formatação inválida
 * (`1,2,3`, `1.`, `.5`, `--1`). Tudo o resto é considerado não numérico.
 */
const NUMERIC_CHARACTERS_ONLY = /^[0-9.,+-]+$/;

export type OperandParseResult = { readonly ok: true; readonly value: DecimalValue } | CalculationError;

/**
 * Valida e converte um operando textual (tal como chega da interface) para
 * `DecimalValue`.
 *
 * Regras:
 * - `null`, `undefined`, texto vazio ou apenas espaços → `OPERAND_EMPTY`;
 * - texto com letras, símbolos ou espaços internos → `OPERAND_NOT_NUMERIC`;
 * - número mal formado (separadores repetidos, separador sem dígitos de um dos
 *   lados, sinal duplicado, expoente, demasiado longo) → `OPERAND_INVALID_FORMAT`;
 * - aceita `,` ou `.` como separador decimal, mas apenas um por operando.
 *
 * Números nativos (`number`) são rejeitados de propósito: converter
 * `0.1 + 0.2` para texto introduziria o erro de representação que o contrato
 * decimal existe para eliminar. A interface deve enviar o texto introduzido.
 */
export function parseOperand(raw: unknown, position: OperandPosition = "A"): OperandParseResult {
  if (raw === null || raw === undefined) return operandEmptyError(position);
  if (typeof raw !== "string") return operandNotNumericError(position);

  const text = raw.trim();
  if (text === "") return operandEmptyError(position);
  if (text.length > MAX_OPERAND_LENGTH) return operandInvalidFormatError(position);

  const match = OPERAND_PATTERN.exec(text);
  if (match === null) {
    return NUMERIC_CHARACTERS_ONLY.test(text) ? operandInvalidFormatError(position) : operandNotNumericError(position);
  }

  const sign = match[1] ?? "";
  const integerDigits = match[2] ?? "";
  const fractionDigits = match[3] ?? "";
  if (integerDigits === "") return operandInvalidFormatError(position);

  const coefficient = BigInt(`${sign === "-" ? "-" : ""}${integerDigits}${fractionDigits}`);
  return { ok: true, value: decimalFromParts(coefficient, fractionDigits.length) };
}
