/**
 * Validação e conversão dos operandos introduzidos como texto.
 *
 * Regras (decisão de produto registada em README.md):
 * - É aceite ponto (`.`) e vírgula (`,`) como separador decimal, no máximo um
 *   separador por número. Não existe suporte a separador de milhares.
 * - Espaços em branco à esquerda e à direita são normalizados antes da conversão.
 * - O sinal (`+`/`-`) é opcional.
 * - Notação científica (`1e5`), prefixos (`0x10`), `Infinity` e `NaN` não são
 *   números válidos para a calculadora.
 */

import { type Decimal, decimalFromParts, formatDecimal, ZERO } from "./decimal";

export type OperandSlot = "A" | "B";

export type OperandErrorCode = "EMPTY" | "MULTIPLE_SEPARATORS" | "NOT_A_NUMBER";

export interface OperandError {
  readonly slot: OperandSlot;
  readonly code: OperandErrorCode;
  /** Mensagem pronta a apresentar ao utilizador, identificando o operando. */
  readonly message: string;
  /** Valor original já normalizado (sem espaços nas extremidades). */
  readonly value: string;
}

export type OperandParseResult =
  | { readonly ok: true; readonly slot: OperandSlot; readonly value: Decimal; readonly normalized: string }
  | { readonly ok: false; readonly error: OperandError };

/** Aceita "7", "-7", "7.5", "7,5", ".5", ",5" — mas não "7." nem "1.2.3". */
const NUMERIC_PATTERN = /^[+-]?(?:\d+|\d*[.,]\d+)$/;

const SEPARATOR_PATTERN = /[.,]/g;

/** Texto de ajuda associado ao campo de operando (inclui a política do separador). */
export const OPERAND_HELP_TEXT =
  "Usa ponto (.) ou vírgula (,) como separador decimal, por exemplo 7.5 ou 7,5. " +
  "Aceita números negativos (ex.: -2.5). Não uses separadores de milhares.";

/** Decisão de produto sobre os separadores decimais aceites. */
export const DECIMAL_SEPARATOR_POLICY = {
  acceptedSeparators: [".", ","],
  maxPerNumber: 1,
  thousandsSeparator: "não suportado",
  normalizedSeparator: ".",
} as const;

export function operandLabel(slot: OperandSlot): string {
  return `Operando ${slot}`;
}

function failure(slot: OperandSlot, code: OperandErrorCode, message: string, value: string): OperandParseResult {
  return { ok: false, error: { slot, code, message, value } };
}

function toDecimal(sign: "-" | "", integerPart: string, fractionPart: string): Decimal {
  const digits = `${integerPart.length > 0 ? integerPart : "0"}${fractionPart}`;
  const unscaled = BigInt(digits);

  if (unscaled === 0n) {
    return ZERO;
  }

  return decimalFromParts(sign === "-" ? -unscaled : unscaled, fractionPart.length);
}

/**
 * Valida e converte um operando textual.
 *
 * Devolve sempre um resultado discriminado — nunca lança — para que a camada de
 * aplicação possa decidir se executa o cálculo.
 */
export function parseOperand(raw: string, slot: OperandSlot): OperandParseResult {
  const normalized = typeof raw === "string" ? raw.trim() : "";

  if (normalized.length === 0) {
    return failure(
      slot,
      "EMPTY",
      `${operandLabel(slot)} inválido: o campo está vazio. Introduz um número.`,
      normalized,
    );
  }

  const separators = normalized.match(SEPARATOR_PATTERN);

  if (separators !== null && separators.length > 1) {
    return failure(
      slot,
      "MULTIPLE_SEPARATORS",
      `${operandLabel(slot)} inválido: formato numérico inválido, usa no máximo um separador decimal (ponto ou vírgula).`,
      normalized,
    );
  }

  if (!NUMERIC_PATTERN.test(normalized)) {
    return failure(
      slot,
      "NOT_A_NUMBER",
      `${operandLabel(slot)} inválido: «${normalized}» não é um número. Usa apenas dígitos, um separador decimal e sinal opcional.`,
      normalized,
    );
  }

  const sign: "-" | "" = normalized.startsWith("-") ? "-" : "";
  const unsigned = normalized.replace(/^[+-]/, "");
  const separatorIndex = unsigned.search(/[.,]/);
  const integerPart = separatorIndex === -1 ? unsigned : unsigned.slice(0, separatorIndex);
  const fractionPart = separatorIndex === -1 ? "" : unsigned.slice(separatorIndex + 1);

  const value = toDecimal(sign, integerPart, fractionPart);

  return { ok: true, slot, value, normalized: formatDecimal(value) };
}
