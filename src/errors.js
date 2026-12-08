/**
 * Códigos de erro estáveis do domínio da calculadora.
 *
 * Os códigos são parte do contrato público: a UI/CLI compara códigos, nunca
 * mensagens, e as mensagens são normalizadas num único sítio.
 */
export const ErrorCode = Object.freeze({
  /** Expressão vazia, só com espaços ou de um tipo que não é texto. */
  EMPTY_EXPRESSION: 'EMPTY_EXPRESSION',
  /** Texto não numérico onde era esperado um operando (ex.: `abc`, `1e3`). */
  INVALID_TOKEN: 'INVALID_TOKEN',
  /** Carácter que parece um operador mas não é suportado (ex.: `$`). */
  INVALID_OPERATOR: 'INVALID_OPERATOR',
  /** Divisão (ou resto) por zero. */
  DIVISION_BY_ZERO: 'DIVISION_BY_ZERO',
  /** Estrutura da expressão inválida (operando em falta, operandos colados, ...). */
  MALFORMED_EXPRESSION: 'MALFORMED_EXPRESSION',
  /** Resultado não finito (overflow), para nunca devolver `Infinity`/`NaN`. */
  RESULT_OVERFLOW: 'RESULT_OVERFLOW',
  /** Falha inesperada: nunca expõe stack trace nem detalhes internos. */
  INTERNAL_ERROR: 'INTERNAL_ERROR',
});

/** Operadores suportados, pela ordem apresentada ao utilizador. */
export const VALID_OPERATORS_LABEL = '+ - * /';

/** Separadores decimais aceites: convenção pt-PT (`,`) e convenção `en` (`.`). */
export const DECIMAL_SEPARATORS = Object.freeze(['.', ',']);

export const INVALID_TOKEN_MESSAGE = 'Entrada inválida: introduza apenas números';
export const DIVISION_BY_ZERO_MESSAGE = 'Erro: divisão por zero não é permitida';
export const EMPTY_EXPRESSION_MESSAGE = 'Entrada inválida: introduza uma expressão';
export const RESULT_OVERFLOW_MESSAGE = 'Erro: resultado fora do intervalo suportado';
export const INTERNAL_ERROR_MESSAGE = 'Erro interno: não foi possível calcular a expressão';

/**
 * Mensagem estável para um operador não suportado.
 * @param {string} operator
 * @returns {string}
 */
export function invalidOperatorMessage(operator) {
  return `Operador inválido: '${operator}' não é suportado. Operadores válidos: ${VALID_OPERATORS_LABEL}`;
}

/**
 * @param {string} code
 * @param {{ operator?: string | null, detail?: string | null }} [meta]
 * @returns {string}
 */
export function buildMessage(code, meta = {}) {
  switch (code) {
    case ErrorCode.INVALID_OPERATOR:
      return invalidOperatorMessage(meta.operator ?? '');
    case ErrorCode.MALFORMED_EXPRESSION:
      return meta.detail ? `Expressão inválida: ${meta.detail}` : 'Expressão inválida';
    case ErrorCode.INVALID_TOKEN:
      return INVALID_TOKEN_MESSAGE;
    case ErrorCode.DIVISION_BY_ZERO:
      return DIVISION_BY_ZERO_MESSAGE;
    case ErrorCode.EMPTY_EXPRESSION:
      return EMPTY_EXPRESSION_MESSAGE;
    case ErrorCode.RESULT_OVERFLOW:
      return RESULT_OVERFLOW_MESSAGE;
    case ErrorCode.INTERNAL_ERROR:
    default:
      return INTERNAL_ERROR_MESSAGE;
  }
}

/**
 * Erro de domínio: representa uma entrada inválida do utilizador.
 * É lançado internamente e convertido num resultado público pela camada de
 * aplicação (`evaluateExpression`), nunca propagado para fora da biblioteca.
 */
export class ExpressionError extends Error {
  /**
   * @param {string} code Um valor de {@link ErrorCode}.
   * @param {{ position?: number | null, operator?: string | null, detail?: string | null }} [meta]
   */
  constructor(code, meta = {}) {
    super(buildMessage(code, meta));
    this.name = 'ExpressionError';
    /** @type {string} */
    this.code = code;
    /** @type {number | null} Índice (0-based) do primeiro carácter problemático. */
    this.position = Number.isInteger(meta.position) ? /** @type {number} */ (meta.position) : null;
    /** @type {string | null} */
    this.operator = meta.operator ?? null;
    /** @type {string | null} */
    this.detail = meta.detail ?? null;
  }
}
