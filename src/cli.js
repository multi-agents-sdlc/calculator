/**
 * Fluxo interativo da calculadora.
 *
 * O loop de menu recebe as funções `ask` (pergunta ao utilizador) e `print`
 * (escreve uma linha) por injeção de dependências. Assim o fluxo completo é
 * testável sem um terminal real e sem mocking de módulos de Node.
 */

import {
  DivisionByZeroError,
  EXIT_OPTION,
  InvalidInputError,
  OPERATIONS,
  formatResult,
  getOperation,
  parseNumber,
} from './calculator.js';

export const MENU_TITLE = '==== Calculadora ====';

/**
 * Linhas do menu apresentado em cada iteração.
 * @returns {string[]}
 */
export function menuLines() {
  const lines = [MENU_TITLE, 'Escolha uma operação:'];

  for (const [option, operation] of Object.entries(OPERATIONS)) {
    lines.push(`  ${option} - ${operation.label}`);
  }

  lines.push(`  ${EXIT_OPTION} - Sair`);

  return lines;
}

/**
 * Corre o ciclo menu -> operação -> resultado até o utilizador escolher sair.
 * Erros de entrada e de domínio são reportados e o menu volta a ser mostrado.
 *
 * @param {{
 *   ask: (question: string) => Promise<string> | string,
 *   print: (line: string) => void,
 * }} io
 * @returns {Promise<number>} código de saída (0 quando termina sem erro)
 */
export async function runCalculator({ ask, print }) {
  if (typeof ask !== 'function' || typeof print !== 'function') {
    throw new TypeError('runCalculator requer as funções "ask" e "print".');
  }

  for (;;) {
    for (const line of menuLines()) {
      print(line);
    }

    const rawChoice = await ask('Opção: ');
    const choice = typeof rawChoice === 'string' ? rawChoice.trim() : '';

    if (choice === EXIT_OPTION) {
      print('A sair da calculadora.');
      return 0;
    }

    let operation;

    try {
      operation = getOperation(choice);
    } catch (error) {
      if (error instanceof InvalidInputError) {
        print(`Erro: ${error.message}`);
        continue;
      }
      throw error;
    }

    try {
      const left = parseNumber(await ask('Primeiro número: '), 'o primeiro operando');
      const right = parseNumber(await ask('Segundo número: '), 'o segundo operando');
      print(formatResult(operation, left, right));
    } catch (error) {
      if (error instanceof InvalidInputError || error instanceof DivisionByZeroError) {
        print(`Erro: ${error.message}`);
        continue;
      }
      throw error;
    }
  }
}
