import { createInterface } from 'node:readline';

import { DomainError } from './errors.js';
import { OPERATIONS, formatNumber } from './calculator.js';
import {
  EOF_MESSAGE,
  EXIT_MESSAGE,
  MENU_PROMPT,
  parseCommand,
  parseOperand,
  parseOperationChoice,
  renderHelp,
  renderMenu,
} from './menu.js';

/**
 * @typedef {object} SessionResult
 * @property {number} exitCode Código de saída do processo (0 = sucesso).
 * @property {'exit-command' | 'eof'} [reason] Motivo do encerramento controlado.
 */

/**
 * Cria uma função que escreve um prompt e devolve a linha seguinte
 * da entrada padrão, ou `null` quando a entrada termina (EOF).
 * @param {import('node:readline').Interface} rl
 * @param {(text: string) => void} write
 * @returns {(prompt: string) => Promise<string | null>}
 */
function createAsker(rl, write) {
  const lines = rl[Symbol.asyncIterator]();

  return async (prompt) => {
    write(prompt);
    const { value, done } = await lines.next();
    if (done) {
      return null;
    }
    return value;
  };
}

/**
 * Executa a sessão interactiva da calculadora.
 *
 * O ciclo é sempre: menu -> escolha -> (operandos -> resultado) -> menu.
 * Apenas dois eventos terminam a sessão, ambos considerados sucesso:
 * o comando de saída explícito e o fim da entrada padrão (EOF).
 *
 * @param {object} [options]
 * @param {NodeJS.ReadableStream} [options.input] Entrada (por omissão `process.stdin`).
 * @param {NodeJS.WritableStream} [options.output] Saída (por omissão `process.stdout`).
 * @param {readonly import('./calculator.js').Operation[]} [options.operations] Operações a apresentar.
 * @returns {Promise<SessionResult>}
 */
export async function runSession({
  input = process.stdin,
  output = process.stdout,
  operations = OPERATIONS,
} = {}) {
  const rl = createInterface({ input, crlfDelay: Infinity, terminal: false });
  const write = (/** @type {string} */ text) => {
    output.write(text);
  };
  const ask = createAsker(rl, write);

  /** @type {SessionResult} */
  const result = { exitCode: 0 };

  try {
    write(renderMenu(operations));

    for (;;) {
      const line = await ask(MENU_PROMPT);

      if (line === null) {
        write(`${EOF_MESSAGE}\n`);
        result.reason = 'eof';
        break;
      }

      const command = parseCommand(line);

      if (command === 'exit') {
        write(`${EXIT_MESSAGE}\n`);
        result.reason = 'exit-command';
        break;
      }

      if (command === 'help') {
        write(renderHelp(operations));
        continue;
      }

      const choice = parseOperationChoice(line, operations);

      if (choice.status !== 'ok' || !choice.operation) {
        write(`${choice.message ?? 'Opção inválida.'}\n`);
        write(renderMenu(operations));
        continue;
      }

      const operation = choice.operation;

      /** @type {number[]} */
      const operands = [];
      let reachedEof = false;

      for (const label of operation.operands) {
        const operandLine = await ask(`Operando ${label}: `);

        if (operandLine === null) {
          reachedEof = true;
          break;
        }

        const parsed = parseOperand(operandLine);

        if (!parsed.ok) {
          write(`${parsed.message ?? 'Erro: operando inválido.'}\n`);
          break;
        }

        operands.push(/** @type {number} */ (parsed.value));
      }

      if (reachedEof) {
        write(`${EOF_MESSAGE}\n`);
        result.reason = 'eof';
        break;
      }

      if (operands.length !== operation.operands.length) {
        // Operando inválido: erro já apresentado, a sessão continua activa.
        write(renderMenu(operations));
        continue;
      }

      try {
        const value = operation.calculate(operands[0], operands[1]);
        const expression = `${formatNumber(operands[0])} ${operation.symbol} ${formatNumber(operands[1])}`;
        write(`Resultado: ${expression} = ${formatNumber(value)}\n`);
      } catch (error) {
        if (!(error instanceof DomainError)) {
          throw error;
        }
        write(`Erro: ${error.message}\n`);
      }

      write(renderMenu(operations));
    }
  } finally {
    rl.close();
  }

  return result;
}
