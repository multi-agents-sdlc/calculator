/**
 * Caso de uso da calculadora de consola.
 *
 * Depende apenas da abstracao {@link PromptIO}, o que permite testar todos os
 * fluxos (validos e invalidos) sem terminal real.
 */

import { calculate, type CalculationErrorCode } from './calculator.js';
import {
  EXIT_LABEL,
  parseMenuChoice,
  renderMenu,
  type MenuEntry,
} from './menu.js';
import {
  DIVISION_BY_ZERO,
  FIRST_OPERAND_PROMPT,
  formatResultMessage,
  INVALID_OPERAND,
  MENU_PROMPT,
  SECOND_OPERAND_PROMPT,
  UNEXPECTED_ERROR,
} from './messages.js';
import { parseOperand } from './validation.js';

export interface PromptIO {
  /** Escreve uma linha de texto para o utilizador. */
  write(text: string): void;
  /** Escreve o prompt e devolve a linha lida, ou `null` no fim da entrada. */
  readLine(prompt: string): Promise<string | null>;
}

export type RunOutcome = 'exit' | 'input-closed';

function describeError(code: CalculationErrorCode): string {
  switch (code) {
    case 'DIVISION_BY_ZERO':
      return DIVISION_BY_ZERO;
    case 'INVALID_OPERAND':
      return INVALID_OPERAND;
    case 'UNKNOWN_OPERATION':
      return UNEXPECTED_ERROR;
    default:
      return UNEXPECTED_ERROR;
  }
}

async function readOperand(
  io: PromptIO,
  prompt: string,
): Promise<number | null> {
  for (;;) {
    const raw = await io.readLine(prompt);

    if (raw === null) {
      return null;
    }

    const parsed = parseOperand(raw);

    if (parsed.ok) {
      return parsed.value;
    }

    io.write(parsed.message);
  }
}

function reportResult(
  io: PromptIO,
  entry: MenuEntry,
  left: number,
  right: number,
): void {
  const result = calculate(entry.operation, left, right);

  if (!result.ok) {
    io.write(describeError(result.code));
    return;
  }

  io.write(
    formatResultMessage({
      label: entry.label,
      symbol: entry.symbol,
      left,
      right,
      value: result.value,
    }),
  );
}

/**
 * Executa o ciclo do menu ate o utilizador escolher sair ou a entrada terminar.
 *
 * Entradas invalidas nunca terminam a aplicacao: apresentam uma mensagem e
 * voltam a pedir dados.
 */
export async function runCalculator(io: PromptIO): Promise<RunOutcome> {
  for (;;) {
    io.write(renderMenu());

    const rawChoice = await io.readLine(MENU_PROMPT);

    if (rawChoice === null) {
      return 'input-closed';
    }

    const choice = parseMenuChoice(rawChoice);

    if (!choice.ok) {
      io.write(choice.message);
      continue;
    }

    if (choice.value.kind === 'exit') {
      io.write(EXIT_LABEL);
      return 'exit';
    }

    const left = await readOperand(io, FIRST_OPERAND_PROMPT);

    if (left === null) {
      return 'input-closed';
    }

    const right = await readOperand(io, SECOND_OPERAND_PROMPT);

    if (right === null) {
      return 'input-closed';
    }

    reportResult(io, choice.value.entry, left, right);
  }
}
