/**
 * Sessão interactiva da calculadora.
 *
 * A sessão é uma máquina de estados alimentada por linhas de texto:
 *   - estado `menu`: interpreta números de operação, `ajuda` e `sair`;
 *   - estado `operands`: recolhe um operando por linha.
 *
 * Não conhece `readline` nem `process`: toda a saída passa por uma função
 * `write`, o que a torna testável sem terminal real.
 */

import { DomainError, formatNumber, parseOperand } from './calculator.js';
import {
  EXIT_COMMAND,
  HELP_COMMAND,
  OPERATIONS,
  buildHelpLines,
  buildMenuLines,
  resolveCommand,
} from './operations.js';

const STATE_MENU = 'menu';
const STATE_OPERANDS = 'operands';

/** Mensagens fixas da sessão. */
export const MESSAGES = Object.freeze({
  welcome: 'Bem-vindo à calculadora em terminal.',
  emptyOption: `Entrada vazia. Introduza o número de uma operação, "${HELP_COMMAND.name}" ou "${EXIT_COMMAND.name}".`,
  exit: 'Aplicação encerrada. Até breve!',
  eof: 'Entrada terminada (EOF). Aplicação encerrada de forma controlada.',
  unexpectedError: 'Erro inesperado ao calcular o resultado. A sessão continua activa.',
});

export class CalculatorSession {
  /**
   * @param {object} [options]
   * @param {ReadonlyArray<object>} [options.operations] catálogo de operações
   * @param {(line: string) => void} [options.write] destino das linhas de saída
   * @param {(operations: ReadonlyArray<object>) => string[]} [options.buildHelp]
   * @param {(operations: ReadonlyArray<object>) => string[]} [options.buildMenu]
   */
  constructor({
    operations = OPERATIONS,
    write = () => {},
    buildHelp = buildHelpLines,
    buildMenu = buildMenuLines,
  } = {}) {
    this.operations = operations;
    this.write = write;
    this.buildHelp = buildHelp;
    this.buildMenu = buildMenu;
    this.state = STATE_MENU;
    this.done = false;
    this.currentOperation = null;
    this.operands = [];
  }

  /** Apresenta a mensagem de boas-vindas e o menu inicial. */
  start() {
    this.write('');
    this.write(MESSAGES.welcome);
    this.showMenu();
    return this;
  }

  /** Reescreve o menu numerado. */
  showMenu() {
    this.writeLines(this.buildMenu(this.operations));
  }

  /**
   * Processa uma linha submetida pelo utilizador.
   *
   * @param {string} rawLine
   * @returns {{ done: boolean, state: string }}
   */
  handleLine(rawLine) {
    if (this.done) {
      return { done: true, state: this.state };
    }

    const line = typeof rawLine === 'string' ? rawLine.trim() : '';

    if (this.state === STATE_OPERANDS) {
      return this.#handleOperandInput(line);
    }

    return this.#handleMenuInput(line);
  }

  /**
   * Encerra a sessão de forma controlada, indicando o motivo.
   *
   * @param {'exit' | 'eof'} [reason]
   */
  end(reason = 'exit') {
    if (this.done) {
      return;
    }

    this.done = true;
    this.#resetToMenu();
    this.write(reason === 'eof' ? MESSAGES.eof : MESSAGES.exit);
  }

  writeLines(lines) {
    for (const line of lines) {
      this.write(line);
    }
  }

  #handleMenuInput(line) {
    const command = resolveCommand(line, this.operations);

    switch (command.type) {
      case 'help':
        this.writeLines(this.buildHelp(this.operations));
        this.showMenu();
        return { done: false, state: this.state };

      case 'exit':
        this.end('exit');
        return { done: true, state: this.state };

      case 'operation':
        this.#beginOperation(command.operation);
        return { done: false, state: this.state };

      default:
        this.#reportInvalidChoice(command);
        return { done: false, state: this.state };
    }
  }

  #reportInvalidChoice(command) {
    if (command.reason === 'empty') {
      this.write(`Erro: ${MESSAGES.emptyOption}`);
    } else if (command.reason === 'unknown-number') {
      this.write(`Erro: a opção "${command.input}" não corresponde a nenhuma operação disponível.`);
    } else {
      this.write(
        `Erro: "${command.input}" não é uma opção válida. Introduza o número de uma operação, "${HELP_COMMAND.name}" ou "${EXIT_COMMAND.name}".`,
      );
    }

    this.showMenu();
  }

  #beginOperation(operation) {
    this.state = STATE_OPERANDS;
    this.currentOperation = operation;
    this.operands = [];
    this.write(`Operação escolhida: ${operation.id} - ${operation.label} (${operation.syntax})`);
    this.#promptOperand();
  }

  #promptOperand() {
    const { operandLabels } = this.currentOperation;
    const index = this.operands.length;
    this.write(`Operando ${index + 1} de ${operandLabels.length} (${operandLabels[index]}):`);
  }

  #handleOperandInput(line) {
    const parsed = parseOperand(line);

    if (!parsed.ok) {
      this.write(`Erro: ${parsed.message}`);
      this.#promptOperand();
      return { done: false, state: this.state };
    }

    this.operands.push(parsed.value);

    if (this.operands.length < this.currentOperation.operandLabels.length) {
      this.#promptOperand();
      return { done: false, state: this.state };
    }

    this.#runCurrentOperation();
    return { done: false, state: this.state };
  }

  #runCurrentOperation() {
    const operation = this.currentOperation;
    const operands = [...this.operands];

    try {
      const result = operation.apply(operands);
      this.write(`Resultado: ${operation.render(operands)} = ${formatNumber(result)}`);
    } catch (error) {
      this.write(this.#formatError(error));
    } finally {
      this.#resetToMenu();
      this.showMenu();
    }
  }

  #formatError(error) {
    if (error instanceof DomainError) {
      return `Erro: ${error.message}`;
    }

    return MESSAGES.unexpectedError;
  }

  #resetToMenu() {
    this.state = STATE_MENU;
    this.currentOperation = null;
    this.operands = [];
  }
}
