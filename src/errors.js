/**
 * Catálogo de erros de domínio e mapeamento erro -> mensagem de utilizador.
 *
 * Os códigos são estáveis (fazem parte do contrato observável da aplicação) e as
 * mensagens vivem num único sítio para garantir consistência entre a CLI e os testes.
 */

export const ERROR_CODES = Object.freeze({
  EMPTY_INPUT: 'EMPTY_INPUT',
  MISSING_OPERAND: 'MISSING_OPERAND',
  INVALID_FORMAT: 'INVALID_FORMAT',
  INVALID_OPERAND: 'INVALID_OPERAND',
  UNKNOWN_OPERATOR: 'UNKNOWN_OPERATOR',
  DIVISION_BY_ZERO: 'DIVISION_BY_ZERO',
  RESULT_OUT_OF_RANGE: 'RESULT_OUT_OF_RANGE',
});

/** Formato de entrada aceite, reutilizado nas mensagens de erro. */
export const EXPECTED_FORMAT = '<número> <operador> <número>';

const EXAMPLE = '2 + 3';

const TEMPLATES = Object.freeze({
  [ERROR_CODES.EMPTY_INPUT]: () =>
    `Erro: entrada vazia. Formato esperado: ${EXPECTED_FORMAT} (ex.: ${EXAMPLE}).`,
  [ERROR_CODES.MISSING_OPERAND]: () =>
    `Erro: faltam operandos. Formato esperado: ${EXPECTED_FORMAT} (ex.: ${EXAMPLE}).`,
  [ERROR_CODES.INVALID_FORMAT]: () =>
    `Erro: entrada inválida. Formato esperado: ${EXPECTED_FORMAT} (ex.: ${EXAMPLE}).`,
  [ERROR_CODES.INVALID_OPERAND]: ({ token }) =>
    `Erro: operando inválido ${quote(token)}. Formato esperado: ${EXPECTED_FORMAT} (ex.: ${EXAMPLE}).`,
  [ERROR_CODES.UNKNOWN_OPERATOR]: ({ operator }) =>
    `Erro: operador desconhecido ${quote(operator)}. Operadores suportados: + - * /.`,
  [ERROR_CODES.DIVISION_BY_ZERO]: () =>
    'Erro: a divisão por zero não é permitida.',
  [ERROR_CODES.RESULT_OUT_OF_RANGE]: () =>
    'Erro: o resultado está fora do intervalo numérico representável.',
});

const FALLBACK_MESSAGE = 'Erro: ocorreu um erro inesperado ao processar a operação.';

function quote(value) {
  return `"${String(value)}"`;
}

/**
 * Cria um erro de domínio imutável.
 *
 * @param {string} code um dos valores de {@link ERROR_CODES}
 * @param {Record<string, unknown>} [meta] detalhes usados na mensagem de utilizador
 * @returns {{ code: string, meta: Readonly<Record<string, unknown>> }}
 */
export function createError(code, meta = {}) {
  if (!Object.hasOwn(TEMPLATES, code)) {
    throw new Error(`Código de erro desconhecido: ${String(code)}`);
  }
  return Object.freeze({ code, meta: Object.freeze({ ...meta }) });
}

/**
 * Traduz um erro de domínio na mensagem apresentada ao utilizador.
 *
 * @param {{ code?: string, meta?: Record<string, unknown> } | null | undefined} error
 * @returns {string}
 */
export function toUserMessage(error) {
  const template = error ? TEMPLATES[error.code] : undefined;
  if (typeof template !== 'function') {
    return FALLBACK_MESSAGE;
  }
  return template(error.meta ?? {});
}
