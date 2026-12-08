/**
 * Erros de validação com código estável e mensagem segura para o utilizador final.
 *
 * A mensagem nunca expõe detalhes internos (stack trace, nome de exceções, tipos
 * de dados): apenas texto compreensível e acionável.
 */

export const ERROR_CODES = Object.freeze({
  OPERATOR_REQUIRED: 'OPERATOR_REQUIRED',
  OPERATOR_INVALID: 'OPERATOR_INVALID',
  OPERAND_REQUIRED: 'OPERAND_REQUIRED',
  OPERAND_NOT_NUMERIC: 'OPERAND_NOT_NUMERIC',
  DIVISION_BY_ZERO: 'DIVISION_BY_ZERO',
  RESULT_NOT_REPRESENTABLE: 'RESULT_NOT_REPRESENTABLE',
  UNEXPECTED: 'UNEXPECTED',
});

/** Mensagem genérica usada quando a falha não é um erro de validação conhecido. */
export const UNEXPECTED_ERROR_MESSAGE =
  'Ocorreu um erro inesperado ao processar o cálculo. Verifica os dados e tenta novamente.';

export class ValidationError extends Error {
  /**
   * @param {string} code
   * @param {string} message mensagem já amigável, escrita para o utilizador final
   */
  constructor(code, message) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
  }
}

/**
 * Converte qualquer erro numa mensagem apresentável.
 * Erros desconhecidos são substituídos pela mensagem genérica.
 *
 * @param {unknown} error
 * @returns {string}
 */
export function toFriendlyMessage(error) {
  if (error instanceof ValidationError) {
    return typeof error.message === 'string' && error.message.trim().length > 0
      ? error.message
      : UNEXPECTED_ERROR_MESSAGE;
  }
  return UNEXPECTED_ERROR_MESSAGE;
}

/**
 * @param {unknown} error
 * @returns {string}
 */
export function toErrorCode(error) {
  return error instanceof ValidationError ? error.code : ERROR_CODES.UNEXPECTED;
}
