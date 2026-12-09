import { evaluate } from '../app/calculatorService.js';
import { formatNumber } from '../app/format.js';
import { getOperationDefinition } from '../domain/operations.js';
import { invalidChoiceMessage, renderMenu, resolveMenuChoice } from './menu.js';

/**
 * @typedef {Object} CalculatorIO
 * @property {(prompt: string) => Promise<string | null>} ask Pergunta ao utilizador; `null` sinaliza fim de entrada.
 * @property {(line: string) => void} write Escreve uma linha de saída.
 */

export const EXIT_MESSAGE = 'A encerrar a calculadora. Até breve!';
export const END_OF_INPUT_MESSAGE = 'Entrada terminada. A encerrar a calculadora.';

/**
 * Ciclo interactivo da calculadora.
 *
 * Erros de utilizador (opção inválida, operando inválido, divisão por zero)
 * são apresentados como mensagens e o ciclo continua; apenas a opção de saída
 * ou o fim de entrada encerram a aplicação.
 *
 * @param {CalculatorIO} io
 * @returns {Promise<number>} código de saída do processo
 */
export async function runCalculator({ ask, write }) {
  if (typeof ask !== 'function' || typeof write !== 'function') {
    throw new TypeError('runCalculator requer as funções ask e write.');
  }

  write(renderMenu());

  for (;;) {
    const rawChoice = await ask('Escolha uma opção: ');

    if (isEndOfInput(rawChoice)) {
      write(END_OF_INPUT_MESSAGE);
      return 0;
    }

    const option = resolveMenuChoice(rawChoice);
    if (option === null) {
      write(invalidChoiceMessage());
      continue;
    }

    if (option.isExit) {
      write(EXIT_MESSAGE);
      return 0;
    }

    const leftInput = await ask('Primeiro número: ');
    if (isEndOfInput(leftInput)) {
      write(END_OF_INPUT_MESSAGE);
      return 0;
    }

    const rightInput = await ask('Segundo número: ');
    if (isEndOfInput(rightInput)) {
      write(END_OF_INPUT_MESSAGE);
      return 0;
    }

    const outcome = evaluate(option.operation, leftInput, rightInput);
    if (outcome.ok) {
      write(`Resultado: ${formatNumber(outcome.result)}`);
    } else {
      write(outcome.message);
    }

    write('');
    write(renderMenu());
  }
}

/**
 * @param {string | null | undefined} value
 * @returns {boolean}
 */
function isEndOfInput(value) {
  return value === null || value === undefined;
}

/**
 * Exposto para documentação/testes que precisem do rótulo da operação.
 *
 * @param {string} operationId
 * @returns {string}
 */
export function describeOperation(operationId) {
  return getOperationDefinition(operationId).label;
}
