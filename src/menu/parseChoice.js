/**
 * Normalização e validação da escolha do utilizador no menu.
 *
 * Contrato: qualquer entrada (válida ou não) produz sempre uma intenção. A
 * função nunca lança excepções, pelo que o ciclo principal nunca termina de
 * forma inesperada por causa de uma entrada mal formada.
 */

import {
  EXIT_ALIASES,
  EXIT_COMMAND,
  HELP_ALIASES,
  HELP_COMMAND,
  OPERATIONS,
  formatOperationRange,
  operationById,
} from './catalog.js';

/** Tipos de intenção devolvidos pelo parsing. */
export const IntentType = Object.freeze({
  OPERATION: 'operation',
  HELP: 'help',
  EXIT: 'exit',
  ERROR: 'error',
});

/** Códigos estáveis de erro de validação da escolha. */
export const MenuChoiceError = Object.freeze({
  INVALID_INPUT: 'INVALID_INPUT',
  EMPTY_INPUT: 'EMPTY_INPUT',
  NOT_A_NUMBER: 'NOT_A_NUMBER',
  NOT_AN_INTEGER: 'NOT_AN_INTEGER',
  OUT_OF_RANGE: 'OUT_OF_RANGE',
});

/**
 * @typedef {import('./catalog.js').Operation} Operation
 *
 * @typedef {object} OperationIntent
 * @property {'operation'} type
 * @property {Operation} operation Operação a executar.
 * @property {number} operationId Identificador da operação (igual a `operation.id`).
 * @property {string} input Entrada normalizada que originou a intenção.
 *
 * @typedef {object} HelpIntent
 * @property {'help'} type
 * @property {string} input Entrada normalizada que originou a intenção.
 *
 * @typedef {object} ExitIntent
 * @property {'exit'} type
 * @property {string} input Entrada normalizada que originou a intenção.
 *
 * @typedef {object} ErrorIntent
 * @property {'error'} type
 * @property {keyof typeof MenuChoiceError} code Código estável do erro.
 * @property {string} message Mensagem pronta a apresentar ao utilizador.
 * @property {string} input Entrada normalizada que originou o erro.
 *
 * @typedef {OperationIntent | HelpIntent | ExitIntent | ErrorIntent} MenuIntent
 */

const INTEGER_PATTERN = /^[+-]?\d+$/;
const NUMERIC_PATTERN = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:e[+-]?\d+)?$/;
const MAX_DESCRIBED_INPUT = 40;

/**
 * Normaliza a entrada lida do terminal: remove acentos, colapsa espaços,
 * apara as extremidades e passa a minúsculas. Devolve `null` quando o valor
 * não é uma string.
 *
 * @param {unknown} raw
 * @returns {string | null}
 */
export function normalizeMenuInput(raw) {
  if (typeof raw !== 'string') return null;
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Descreve a entrada para inclusão em mensagens de erro, truncando valores
 * excessivamente longos para manter a mensagem legível.
 *
 * @param {string} normalized
 * @returns {string}
 */
function describeInput(normalized) {
  if (normalized.length <= MAX_DESCRIBED_INPUT) return normalized;
  return `${normalized.slice(0, MAX_DESCRIBED_INPUT)}...`;
}

/**
 * Constrói a instrução comum usada nas mensagens de erro.
 *
 * @param {ReadonlyArray<Operation>} operations
 * @returns {string}
 */
function instructionsFor(operations) {
  const range = formatOperationRange(operations);
  const options =
    range === '' ? 'o número de uma operação' : `o número de uma operação (${range})`;
  return `Introduza ${options}, "${HELP_COMMAND}" ou "${EXIT_COMMAND}".`;
}

/**
 * @param {keyof typeof MenuChoiceError} code
 * @param {string} message
 * @param {string} input
 * @returns {ErrorIntent}
 */
function errorIntent(code, message, input) {
  return { type: IntentType.ERROR, code, message, input };
}

/**
 * Valida e classifica a escolha do utilizador.
 *
 * Aceita o identificador numérico de cada operação do catálogo e os comandos
 * textuais de ajuda e de saída (incluindo sinónimos), ignorando espaços,
 * maiúsculas e acentos. Qualquer outro valor produz uma intenção de erro com
 * mensagem clara — nunca uma excepção.
 *
 * @param {unknown} raw Linha lida da entrada padrão (ou qualquer valor a validar).
 * @param {{ operations?: ReadonlyArray<Operation>, helpAliases?: ReadonlyArray<string>, exitAliases?: ReadonlyArray<string> }} [options]
 * @returns {MenuIntent}
 */
export function parseMenuChoice(raw, options = {}) {
  const {
    operations = OPERATIONS,
    helpAliases = HELP_ALIASES,
    exitAliases = EXIT_ALIASES,
  } = options;

  const instructions = instructionsFor(operations);
  const normalized = normalizeMenuInput(raw);

  if (normalized === null) {
    return errorIntent(MenuChoiceError.INVALID_INPUT, `Entrada inválida. ${instructions}`, '');
  }

  if (normalized === '') {
    return errorIntent(MenuChoiceError.EMPTY_INPUT, `Não introduziu nada. ${instructions}`, normalized);
  }

  if (exitAliases.includes(normalized)) {
    return { type: IntentType.EXIT, input: normalized };
  }

  if (helpAliases.includes(normalized)) {
    return { type: IntentType.HELP, input: normalized };
  }

  const described = describeInput(normalized);

  if (INTEGER_PATTERN.test(normalized)) {
    const operation = operationById(Number.parseInt(normalized, 10), operations);
    if (operation === null) {
      return errorIntent(
        MenuChoiceError.OUT_OF_RANGE,
        `Opção inválida: "${described}". ${instructions}`,
        normalized,
      );
    }
    return {
      type: IntentType.OPERATION,
      operation,
      operationId: operation.id,
      input: normalized,
    };
  }

  if (NUMERIC_PATTERN.test(normalized)) {
    return errorIntent(
      MenuChoiceError.NOT_AN_INTEGER,
      `Opção inválida: "${described}". As operações são identificadas por números inteiros (${formatOperationRange(operations)}).`,
      normalized,
    );
  }

  return errorIntent(
    MenuChoiceError.NOT_A_NUMBER,
    `Entrada inválida: "${described}". ${instructions}`,
    normalized,
  );
}
