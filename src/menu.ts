/**
 * Menu interativo: opcoes disponiveis, renderizacao e interpretacao da escolha.
 */

import type { Operation } from './calculator.js';
import { INVALID_MENU_OPTION, MENU_TITLE } from './messages.js';
import type { ParseResult } from './validation.js';

export interface MenuEntry {
  readonly option: number;
  readonly operation: Operation;
  readonly label: string;
  readonly symbol: string;
}

export const OPERATION_MENU: readonly MenuEntry[] = [
  { option: 1, operation: 'add', label: 'Adição', symbol: '+' },
  { option: 2, operation: 'subtract', label: 'Subtração', symbol: '-' },
  { option: 3, operation: 'multiply', label: 'Multiplicação', symbol: '×' },
  { option: 4, operation: 'divide', label: 'Divisão', symbol: '÷' },
];

export const EXIT_OPTION = 5;
export const EXIT_LABEL = 'Sair';

export type MenuChoice =
  | { readonly kind: 'operation'; readonly entry: MenuEntry }
  | { readonly kind: 'exit' };

export function renderMenu(): string {
  const lines = [MENU_TITLE];

  for (const entry of OPERATION_MENU) {
    lines.push(`  ${entry.option}. ${entry.label}`);
  }

  lines.push(`  ${EXIT_OPTION}. ${EXIT_LABEL}`);

  return lines.join('\n');
}

export function findOperationEntry(option: number): MenuEntry | undefined {
  return OPERATION_MENU.find((entry) => entry.option === option);
}

/**
 * Interpreta a escolha do menu, rejeitando qualquer valor fora das opcoes
 * apresentadas (texto, vazio, zero, negativos ou numeros por apresentar).
 */
export function parseMenuChoice(raw: string): ParseResult<MenuChoice> {
  const normalized = raw.trim();

  if (!/^\d+$/.test(normalized)) {
    return { ok: false, message: INVALID_MENU_OPTION };
  }

  const option = Number(normalized);

  if (option === EXIT_OPTION) {
    return { ok: true, value: { kind: 'exit' } };
  }

  const entry = findOperationEntry(option);

  if (entry === undefined) {
    return { ok: false, message: INVALID_MENU_OPTION };
  }

  return { ok: true, value: { kind: 'operation', entry } };
}
