/**
 * Mapeamento erro de domínio → mensagem apresentada ao utilizador.
 *
 * As mensagens vivem fora do domínio para que as regras de negócio não
 * dependam de texto de interface. Toda mensagem de erro de entrada indica o
 * formato esperado.
 */

import { ErrorCode } from "./result.js";

/** Formato de entrada documentado no README. */
export const EXPECTED_FORMAT = "<número> <operador> <número>";

const MENU = "+ - * /";

const MESSAGES = Object.freeze({
  [ErrorCode.EMPTY_INPUT]: `Erro: introduz uma expressão no formato ${EXPECTED_FORMAT}.`,
  [ErrorCode.INVALID_INPUT]: `Erro: entrada inválida. Formato esperado: ${EXPECTED_FORMAT}.`,
  [ErrorCode.MISSING_OPERAND]: `Erro: faltam operandos. Formato esperado: ${EXPECTED_FORMAT}.`,
  [ErrorCode.NON_NUMERIC_OPERAND]: `Erro: os operandos devem ser números. Formato esperado: ${EXPECTED_FORMAT}.`,
  [ErrorCode.UNKNOWN_OPERATOR]: `Erro: operador desconhecido. Usa um destes: ${MENU}. Formato esperado: ${EXPECTED_FORMAT}.`,
  [ErrorCode.DIVISION_BY_ZERO]: "Erro: a divisão por zero não é permitida. Tenta novamente.",
  [ErrorCode.INVALID_RESULT]: `Erro: o resultado não é um número válido. Formato esperado: ${EXPECTED_FORMAT}.`,
  UNKNOWN_ERROR: `Erro: não foi possível processar a entrada. Formato esperado: ${EXPECTED_FORMAT}.`,
});

/** Mensagem genérica usada quando o erro não tem código conhecido. */
export const FALLBACK_MESSAGE = MESSAGES.UNKNOWN_ERROR;

/**
 * @param {{ code?: string } | null | undefined} error
 * @returns {string} mensagem pronta a mostrar ao utilizador
 */
export function messageFor(error) {
  const code = error?.code;
  return (code && MESSAGES[code]) || FALLBACK_MESSAGE;
}
