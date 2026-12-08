/**
 * Sessão interactiva da calculadora em terminal.
 *
 * A sessão é agnóstica ao processo: recebe linhas e escreve texto através de uma
 * função `write` injectada, o que permite testar o fluxo completo (menu,
 * repetição, ajuda, erros e saída) de forma determinística.
 */

import { CalculatorError } from '../domain/calculator.js';
import {
  EXIT_ALIASES,
  HELP_ALIASES,
  findOperation,
  renderHelp,
  renderMenu,
} from './operations.js';

export const EXIT_MESSAGE = 'A encerrar a calculadora. Até logo!';

export const END_OF_INPUT_MESSAGE = 'Entrada terminada. A encerrar a calculadora.';

/**
 * Converte a linha introduzida num operando numérico.
 *
 * @param {string} raw
 * @returns {number}
 * @throws {CalculatorError} quando a entrada não representa um número finito
 */
export function parseOperand(raw) {
  const text = typeof raw === 'string' ? raw.trim() : '';

  if (text === '') {
    throw new CalculatorError(
      'INVALID_OPERAND',
      'operando inválido (entrada vazia). Introduz um número (ex.: 12 ou 3,5).',
    );
  }

  const value = Number(text.replace(',', '.'));

  if (!Number.isFinite(value)) {
    throw new CalculatorError(
      'INVALID_OPERAND',
      `operando inválido "${text}". Introduz um número (ex.: 12 ou 3,5).`,
    );
  }

  return value;
}

/**
 * Formata o resultado sem ruído de vírgula flutuante.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatResult(value) {
  if (!Number.isFinite(value)) {
    throw new CalculatorError(
      'RESULT_NOT_FINITE',
      'O resultado não é um número finito. Verifica os operandos.',
    );
  }

  if (Number.isInteger(value)) {
    return String(value);
  }

  return String(Number(value.toFixed(10)));
}

/**
 * @param {unknown} error
 * @returns {string}
 */
function formatError(error) {
  if (error instanceof CalculatorError) {
    return `Erro: ${error.message}`;
  }

  const message = error instanceof Error ? error.message : String(error);

  return `Erro inesperado: ${message}`;
}

/**
 * @param {string} line
 * @returns {string}
 */
function invalidOptionMessage(line) {
  if (line === '') {
    return 'Erro: opção inválida (entrada vazia). Introduz o número de uma operação, "ajuda" ou "sair".';
  }

  return `Erro: opção inválida "${line}". Introduz o número de uma operação, "ajuda" ou "sair".`;
}

/**
 * @typedef {'menu' | 'operands' | 'closed'} SessionState
 */

export class TerminalSession {
  /** @type {SessionState} */
  #state = 'menu';

  /** @type {{ operation: import('./operations.js').Operation, operands: number[] } | null} */
  #pending = null;

  /** @type {(text: string) => void} */
  #write;

  /**
   * @param {{ write: (text: string) => void }} options
   */
  constructor({ write }) {
    if (typeof write !== 'function') {
      throw new TypeError('TerminalSession requer uma função write.');
    }

    this.#write = write;
  }

  /** @returns {boolean} */
  get closed() {
    return this.#state === 'closed';
  }

  /**
   * Apresenta o cabeçalho e o menu inicial.
   */
  start() {
    this.#write('=== Calculadora ===\n');
    this.#showMenu();
  }

  /**
   * Processa uma linha introduzida pelo utilizador. Nunca propaga erros: qualquer
   * falha é apresentada e a sessão regressa ao menu, mantendo-se activa.
   *
   * @param {string} rawLine
   */
  handleLine(rawLine) {
    if (this.#state === 'closed') {
      return;
    }

    const line = typeof rawLine === 'string' ? rawLine.trim() : '';

    try {
      if (this.#state === 'operands') {
        this.#handleOperand(line);
      } else {
        this.#handleCommand(line);
      }
    } catch (error) {
      this.#pending = null;
      this.#state = 'menu';
      this.#write(`${formatError(error)}\n`);
      this.#showMenu();
    }
  }

  /**
   * Encerra a sessão de forma controlada quando a entrada padrão termina (EOF).
   */
  finish() {
    if (this.#state === 'closed') {
      return;
    }

    this.#state = 'closed';
    this.#write(`${END_OF_INPUT_MESSAGE}\n`);
  }

  /**
   * @param {string} line
   */
  #handleCommand(line) {
    if (line === '') {
      this.#write(`${invalidOptionMessage('')}\n`);
      this.#showMenu();
      return;
    }

    const command = line.toLowerCase();

    if (EXIT_ALIASES.includes(command)) {
      this.#state = 'closed';
      this.#write(`${EXIT_MESSAGE}\n`);
      return;
    }

    if (HELP_ALIASES.includes(command)) {
      this.#write(`${renderHelp()}\n`);
      this.#showMenu();
      return;
    }

    const operation = findOperation(line);

    if (operation === null) {
      this.#write(`${invalidOptionMessage(line)}\n`);
      this.#showMenu();
      return;
    }

    this.#pending = { operation, operands: [] };
    this.#state = 'operands';
    this.#write(`${operation.name} - ${operation.operandLabels[0]}: `);
  }

  /**
   * @param {string} line
   */
  #handleOperand(line) {
    const pending = this.#pending;

    if (pending === null) {
      this.#state = 'menu';
      this.#showMenu();
      return;
    }

    pending.operands.push(parseOperand(line));

    if (pending.operands.length < pending.operation.operandLabels.length) {
      const nextLabel = pending.operation.operandLabels[pending.operands.length];
      this.#write(`${nextLabel}: `);
      return;
    }

    const result = pending.operation.compute(pending.operands);

    this.#pending = null;
    this.#state = 'menu';
    this.#write(`Resultado: ${formatResult(result)}\n`);
    this.#showMenu();
  }

  #showMenu() {
    this.#write(renderMenu());
  }
}
