import { calculate } from '../domain/calculator.js';
import { CalculatorError } from '../domain/errors.js';
import type { Operation } from '../domain/operations.js';
import { describeCalculation, parseOperand } from './format.js';
import {
  CANCELLED_MESSAGE,
  EOF_MESSAGE,
  EXIT_MESSAGE,
  PROMPT,
  isExitCommand,
  isHelpCommand,
  parseSelection,
  renderBanner,
  renderHelp,
  renderMenu,
} from './menu.js';

/**
 * Porta de entrada/saída da sessão. Mantém o ciclo principal independente do
 * terminal real (readline, pipes, etc.) para poder ser testado com fakes.
 */
export interface SessionIO {
  /** Devolve a linha introduzida ou `null` quando a entrada é fechada (EOF). */
  readLine(prompt: string): Promise<string | null>;
  write(chunk: string): void;
}

export const EXIT_CODE_OK = 0;

type OperandOutcome =
  | { readonly kind: 'ok'; readonly operands: readonly number[] }
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'eof' };

function operandPrompt(operation: Operation, index: number): string {
  if (operation.arity === 1) {
    return 'Operando: ';
  }
  return index === 0 ? 'Primeiro operando: ' : 'Segundo operando: ';
}

async function readOperands(io: SessionIO, operation: Operation): Promise<OperandOutcome> {
  const operands: number[] = [];

  for (let index = 0; index < operation.arity; index += 1) {
    const raw = await io.readLine(operandPrompt(operation, index));

    if (raw === null) {
      return { kind: 'eof' };
    }

    const parsed = parseOperand(raw);

    if (!parsed.ok) {
      io.write(`${parsed.message}\n${CANCELLED_MESSAGE}\n`);
      return { kind: 'cancelled' };
    }

    operands.push(parsed.value);
  }

  return { kind: 'ok', operands };
}

/**
 * Ciclo principal da sessão: menu -> escolha -> operandos -> cálculo ->
 * resultado -> menu, até o utilizador pedir para sair ou a entrada fechar.
 *
 * Devolve o código de saída do processo. Nunca lança erros de domínio.
 */
export async function runSession(io: SessionIO): Promise<number> {
  io.write(`${renderBanner()}\n`);

  for (;;) {
    const rawChoice = await io.readLine(PROMPT);

    if (rawChoice === null) {
      io.write(`\n${EOF_MESSAGE}\n`);
      return EXIT_CODE_OK;
    }

    if (isExitCommand(rawChoice)) {
      io.write(`${EXIT_MESSAGE}\n`);
      return EXIT_CODE_OK;
    }

    if (isHelpCommand(rawChoice)) {
      io.write(`${renderHelp()}\n\n${renderMenu()}\n`);
      continue;
    }

    const selection = parseSelection(rawChoice);

    if (!selection.ok) {
      io.write(`${selection.message}\n\n${renderMenu()}\n`);
      continue;
    }

    const outcome = await readOperands(io, selection.operation);

    if (outcome.kind === 'eof') {
      io.write(`\n${EOF_MESSAGE}\n`);
      return EXIT_CODE_OK;
    }

    if (outcome.kind === 'cancelled') {
      io.write(`\n${renderMenu()}\n`);
      continue;
    }

    try {
      const result = calculate(selection.operation.id, outcome.operands);
      io.write(`${describeCalculation(result)}\n\n${renderMenu()}\n`);
    } catch (error) {
      if (!(error instanceof CalculatorError)) {
        throw error;
      }
      io.write(`${error.message}\n\n${renderMenu()}\n`);
    }
  }
}
