/**
 * Validação e normalização de entrada (camada de aplicação).
 *
 * Todo o input é tratado como não confiável: pode vir do terminal, de um
 * ficheiro ou de um pedido HTTP. As funções aqui lançam `CalculationError`
 * (nunca devolvem `NaN`, `Infinity` ou valores parciais).
 */

import { isSupportedOperator } from "../domain/calculator.js";
import {
  invalidInputFormat,
  invalidOperand,
  invalidOperator,
  missingInput,
} from "../domain/errors.js";
import type { Operator } from "../domain/messages.js";

export interface CalculationInput {
  readonly left: string;
  readonly operator: string;
  readonly right: string;
}

/** Apenas dígitos com sinal e separador decimal (`.` ou `,`). */
const NUMERIC_PATTERN = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;

/** Aceita `2+3`, `2 * 3` ou `-2/-4` como linha compacta. */
const COMPACT_EXPRESSION = /^([^\s+\-*/]+)\s*([+\-*/])\s*([^\s+\-*/]+)$/;

/** Normaliza texto numérico: remove espaços e aceita vírgula decimal (`3,5` → `3.5`). */
export function normalizeNumericText(raw: string): string {
  return raw.trim().replace(",", ".");
}

export function parseOperand(field: string, raw: string): number {
  const text = normalizeNumericText(raw);

  if (text === "") {
    throw missingInput(field);
  }

  if (!NUMERIC_PATTERN.test(text)) {
    throw invalidOperand(field, raw);
  }

  const value = Number(text);
  if (!Number.isFinite(value)) {
    throw invalidOperand(field, raw);
  }

  return value;
}

export function parseOperator(raw: string): Operator {
  const text = raw.trim();

  if (text === "") {
    throw missingInput("operador");
  }

  if (!isSupportedOperator(text)) {
    throw invalidOperator(raw);
  }

  return text;
}

/**
 * Divide uma linha de input nos seus três componentes.
 * Não valida os valores — apenas a estrutura — para que cada erro receba a
 * mensagem mais específica possível na fronteira de erro.
 */
export function parseInputLine(rawLine: string): CalculationInput {
  const trimmed = rawLine.trim();

  if (trimmed === "") {
    throw missingInput("operação");
  }

  const tokens = trimmed.split(/\s+/);
  const [first, second, third] = tokens;
  if (tokens.length === 3 && first && second && third) {
    return { left: first, operator: second, right: third };
  }

  if (tokens.length > 3) {
    throw invalidInputFormat(rawLine);
  }

  const compact = COMPACT_EXPRESSION.exec(trimmed);
  const compactLeft = compact?.[1];
  const compactOperator = compact?.[2];
  const compactRight = compact?.[3];
  if (compactLeft && compactOperator && compactRight) {
    return { left: compactLeft, operator: compactOperator, right: compactRight };
  }

  throw invalidInputFormat(rawLine);
}
