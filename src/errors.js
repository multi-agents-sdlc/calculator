/**
 * Catálogo ÚNICO de mensagens de erro da calculadora.
 *
 * Regras de redação (ver `docs/error-catalog.md`):
 * - linguagem do utilizador: sem stack trace, sem nomes de exceções, sem jargão técnico;
 * - cada mensagem inclui sempre uma ação sugerida;
 * - qualquer ponto de entrada (CLI, API, UI) consome este catálogo, para que a
 *   redação não divirja entre camadas.
 *
 * Este módulo é a única fonte de verdade para: códigos internos de erro,
 * condições objetivas de deteção e texto apresentado ao utilizador.
 */

/** Operadores suportados pela calculadora. @type {readonly string[]} */
export const SUPPORTED_OPERATORS = Object.freeze(["+", "-", "*", "/"]);

/** Operadores suportados, prontos a apresentar ao utilizador. */
export const SUPPORTED_OPERATORS_TEXT = SUPPORTED_OPERATORS.join(" ");

/**
 * Identificadores internos de erro.
 * São estáveis e servem para telemetria/logs; nunca são mostrados ao utilizador.
 */
export const ERROR_CODES = Object.freeze({
  OPERAND_EMPTY: "E_OPERAND_EMPTY",
  OPERAND_NOT_NUMERIC: "E_OPERAND_NOT_NUMERIC",
  OPERATOR_EMPTY: "E_OPERATOR_EMPTY",
  OPERATOR_UNSUPPORTED: "E_OPERATOR_UNSUPPORTED",
  DIVISION_BY_ZERO: "E_DIVISION_BY_ZERO",
  UNEXPECTED: "E_UNEXPECTED",
});

/**
 * @typedef {"E_OPERAND_EMPTY"
 *   | "E_OPERAND_NOT_NUMERIC"
 *   | "E_OPERATOR_EMPTY"
 *   | "E_OPERATOR_UNSUPPORTED"
 *   | "E_DIVISION_BY_ZERO"
 *   | "E_UNEXPECTED"} ErrorCode
 */

/**
 * @typedef {Object} CatalogEntry
 * @property {string} condition Condição objetiva de deteção (verificável).
 * @property {string} template Mensagem ao utilizador; usa `{field}` e `{operator}`.
 */

/**
 * Catálogo caso → condição de deteção → mensagem.
 * @type {Readonly<Record<ErrorCode, CatalogEntry>>}
 */
export const ERROR_CATALOG = Object.freeze({
  [ERROR_CODES.OPERAND_EMPTY]: {
    condition:
      "O operando está ausente (null/undefined) ou, depois de remover espaços, tem comprimento zero.",
    template: "O campo «{field}» está vazio. Introduza um número, por exemplo 12 ou 3,5.",
  },
  [ERROR_CODES.OPERAND_NOT_NUMERIC]: {
    condition:
      "O operando não é um número finito: número NaN/Infinity ou texto que não corresponde a um decimal simples (dígitos, sinal opcional, um único separador decimal).",
    template:
      "O valor introduzido em «{field}» não é um número válido. Introduza apenas números, por exemplo 12 ou 3,5, sem letras nem símbolos.",
  },
  [ERROR_CODES.OPERATOR_EMPTY]: {
    condition: "O operador está ausente (null/undefined) ou, depois de remover espaços, tem comprimento zero.",
    template: "Não indicou qual a operação a realizar. Indique um dos operadores válidos: {operators}.",
  },
  [ERROR_CODES.OPERATOR_UNSUPPORTED]: {
    condition:
      "O operador, depois de remover espaços, não pertence ao conjunto de operadores suportados (+ - * /).",
    template: "O operador «{operator}» não é válido. Indique um dos operadores válidos: {operators}.",
  },
  [ERROR_CODES.DIVISION_BY_ZERO]: {
    condition: "O operador é '/' e o divisor é numericamente igual a zero.",
    template: "Não é possível dividir por zero. Introduza um divisor diferente de zero.",
  },
  [ERROR_CODES.UNEXPECTED]: {
    condition:
      "Qualquer falha não classificada pelo catálogo; é o fallback para nunca propagar detalhes internos.",
    template:
      "Não foi possível concluir o cálculo. Verifique os valores introduzidos e tente novamente.",
  },
});

const PLACEHOLDER_PATTERN = /\{(\w+)\}/g;
const CONTROL_CHARS_PATTERN = /[\u0000-\u001F\u007F]+/g;
const MAX_ECHO_LENGTH = 24;

/**
 * Normaliza um valor introduzido pelo utilizador para ser ecoado numa mensagem,
 * sem quebrar a interface: sem caracteres de controlo, espaço colapsado e truncado.
 * @param {unknown} value
 * @param {number} [maxLength]
 * @returns {string}
 */
export function sanitizeForDisplay(value, maxLength = MAX_ECHO_LENGTH) {
  const text = String(value ?? "")
    .replace(CONTROL_CHARS_PATTERN, " ")
    .replace(/\s+/g, " ")
    .trim();

  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}

/**
 * Preenche os placeholders de um template do catálogo.
 * @param {string} template
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
export function formatErrorMessage(template, params = {}) {
  const values = { operators: SUPPORTED_OPERATORS_TEXT, ...params };

  return template
    .replace(PLACEHOLDER_PATTERN, (_, key) => (key in values ? String(values[key]) : ""))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Devolve a mensagem ao utilizador para um código do catálogo.
 * Códigos desconhecidos caem no fallback seguro (`E_UNEXPECTED`).
 * @param {ErrorCode | string} code
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
export function messageFor(code, params = {}) {
  const entry = /** @type {Record<string, CatalogEntry>} */ (ERROR_CATALOG)[code];
  const safeEntry = entry ?? ERROR_CATALOG[ERROR_CODES.UNEXPECTED];

  return formatErrorMessage(safeEntry.template, params);
}

/**
 * Indica se o código pertence ao catálogo conhecido.
 * @param {unknown} code
 * @returns {boolean}
 */
export function isKnownErrorCode(code) {
  return typeof code === "string" && Object.prototype.hasOwnProperty.call(ERROR_CATALOG, code);
}

/**
 * Erro de validação de entrada.
 * O objeto `Error` transporta contexto interno (código, parâmetros) para logs;
 * a superfície pública mostra apenas `{ code, message }` via `toPublicError`.
 */
export class InputError extends Error {
  /**
   * @param {ErrorCode | string} code
   * @param {Record<string, unknown>} [params]
   */
  constructor(code, params = {}) {
    super(messageFor(code, params));
    this.name = "InputError";
    this.code = isKnownErrorCode(code) ? code : ERROR_CODES.UNEXPECTED;
    this.params = Object.freeze({ ...params });
  }

  /**
   * Representação segura para apresentar (CLI, resposta HTTP, UI).
   * @returns {{ code: ErrorCode, message: string }}
   */
  toPublicError() {
    return { code: /** @type {ErrorCode} */ (this.code), message: this.message };
  }
}

/**
 * Converte qualquer falha numa estrutura pública estável, sem stack trace,
 * sem nomes de exceções e sem tipos de dados internos.
 * @param {unknown} error
 * @returns {{ code: ErrorCode, message: string }}
 */
export function toPublicError(error) {
  if (error instanceof InputError) {
    return error.toPublicError();
  }

  return {
    code: ERROR_CODES.UNEXPECTED,
    message: messageFor(ERROR_CODES.UNEXPECTED),
  };
}
