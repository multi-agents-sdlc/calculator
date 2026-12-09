import { ErrorCode } from './errors.js';

/** Formato aceite, reutilizado nas mensagens de erro. */
export const INPUT_FORMAT = '<número> <operador> <número>';

/** Mensagem única para qualquer problema de formato/entrada. */
export const INVALID_INPUT_MESSAGE =
  `Entrada inválida. Use o formato ${INPUT_FORMAT}, por exemplo "2 + 3".`;

/** Mensagem explícita para divisão por zero. */
export const DIVISION_BY_ZERO_MESSAGE =
  'Erro: a divisão por zero não é permitida. Introduza um divisor diferente de 0.';

/** Mensagem para resultados não representáveis (overflow). */
export const RESULT_NOT_FINITE_MESSAGE =
  `Erro: o resultado não é representável. Use números de magnitude mais pequena (formato ${INPUT_FORMAT}).`;

/**
 * Mapeamento erro de domínio -> mensagem para o utilizador.
 *
 * Códigos desconhecidos caem numa mensagem genérica de formato: nunca expomos
 * detalhes internos nem stack traces na consola.
 *
 * @param {{ code?: string } | null | undefined} error
 * @returns {string}
 */
export function toUserMessage(error) {
  switch (error?.code) {
    case ErrorCode.DIVISION_BY_ZERO:
      return DIVISION_BY_ZERO_MESSAGE;
    case ErrorCode.RESULT_NOT_FINITE:
      return RESULT_NOT_FINITE_MESSAGE;
    case ErrorCode.MISSING_OPERANDS:
    case ErrorCode.UNKNOWN_OPERATOR:
    case ErrorCode.NOT_A_NUMBER:
    case ErrorCode.INVALID_FORMAT:
      return INVALID_INPUT_MESSAGE;
    default:
      return INVALID_INPUT_MESSAGE;
  }
}
