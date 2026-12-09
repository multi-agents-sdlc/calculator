import { Operation } from '../domain/operations.js';

/**
 * @typedef {Object} MenuOption
 * @property {string} key
 * @property {string} label
 * @property {string | null} operation
 * @property {boolean} [isExit]
 */

/** @type {readonly MenuOption[]} */
export const MENU_OPTIONS = Object.freeze([
  Object.freeze({ key: '1', label: 'Adição', operation: Operation.ADD }),
  Object.freeze({ key: '2', label: 'Subtração', operation: Operation.SUBTRACT }),
  Object.freeze({ key: '3', label: 'Multiplicação', operation: Operation.MULTIPLY }),
  Object.freeze({ key: '4', label: 'Divisão', operation: Operation.DIVIDE }),
  Object.freeze({ key: '0', label: 'Sair', operation: null, isExit: true }),
]);

export const MENU_KEYS = Object.freeze(MENU_OPTIONS.map((option) => option.key));

/**
 * @returns {string}
 */
export function renderMenu() {
  const lines = ['', '=== Calculadora ==='];
  for (const option of MENU_OPTIONS) {
    lines.push(`  ${option.key} - ${option.label}`);
  }
  return lines.join('\n');
}

/**
 * @param {unknown} raw
 * @returns {MenuOption | null}
 */
export function resolveMenuChoice(raw) {
  if (typeof raw !== 'string') {
    return null;
  }
  const key = raw.trim();
  return MENU_OPTIONS.find((option) => option.key === key) ?? null;
}

/**
 * @returns {string}
 */
export function invalidChoiceMessage() {
  return `Opção inválida. Escolha uma das opções: ${MENU_KEYS.join(', ')}.`;
}
