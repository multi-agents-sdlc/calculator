/**
 * Catálogo de mensagens apresentadas ao utilizador final.
 *
 * Regras:
 * - linguagem simples, orientada à ação (o que corrigir e como tentar de novo);
 * - nunca expor stack traces, nomes de exceções, tipos de dados ou detalhes internos;
 * - a lista de operadores suportados é derivada da constante, para não divergir.
 */

import { isCalculationError, type CalculationErrorCode } from "./errors.js";

export const SUPPORTED_OPERATORS = ["+", "-", "*", "/"] as const;

export type Operator = (typeof SUPPORTED_OPERATORS)[number];

const SUPPORTED_OPERATORS_TEXT = SUPPORTED_OPERATORS.join(" ");

const MESSAGE_CATALOG: Record<CalculationErrorCode, string> = {
  MISSING_INPUT: "Por favor, preencha os dois operandos e o operador.",
  INVALID_INPUT_FORMAT:
    'Formato inválido. Introduza a operação como "operando operador operando" (exemplo: 2 + 3).',
  INVALID_OPERAND: "O valor introduzido deve ser numérico (exemplo: 2 ou 3.5).",
  INVALID_OPERATOR: `Operador inválido. Operadores suportados: ${SUPPORTED_OPERATORS_TEXT}.`,
  DIVISION_BY_ZERO:
    "Não é possível dividir por zero. Introduza um divisor diferente de zero.",
};

/** Mensagem usada para falhas inesperadas (não mapeadas para o catálogo). */
export const GENERIC_ERROR_MESSAGE =
  "Não foi possível concluir o cálculo. Verifique os dados e tente novamente.";

export function messageForCode(code: CalculationErrorCode): string {
  return MESSAGE_CATALOG[code];
}

/**
 * Converte qualquer falha numa mensagem segura para o utilizador.
 * Erros não mapeados caem sempre na mensagem genérica.
 */
export function messageFor(error: unknown): string {
  if (!isCalculationError(error)) {
    return GENERIC_ERROR_MESSAGE;
  }
  return messageForCode(error.code) ?? GENERIC_ERROR_MESSAGE;
}
