/**
 * Ciclo de sessão da calculadora.
 *
 * Responsabilidades:
 *  - apresentar o menu de ajuda no arranque;
 *  - ler comandos linha a linha (iterável assíncrono injectado);
 *  - delegar o cálculo num handler injectado;
 *  - tratar o comando de encerramento de forma limpa: mensagem de despedida,
 *    fim do ciclo de leitura e libertação de recursos via `onExit`.
 *
 * O iterável de linhas é injectado para que o comportamento seja testável sem
 * terminal real, mantendo `src/index.js` como única camada que fala com stdin.
 */

import { COMMAND_TYPES, parseCommand } from './commands.js';
import { EMPTY_INPUT_MESSAGE, GOODBYE_MESSAGE, HELP_TEXT, formatError, formatResult } from './messages.js';

/**
 * @typedef {object} SessionOptions
 * @property {AsyncIterable<string>} lines Linhas submetidas pelo utilizador.
 * @property {(line: string) => void} [write] Escrita de uma linha no terminal.
 * @property {(command: { name: string, args: string[] }) => unknown} [calculate] Handler de cálculo.
 * @property {string} [helpText] Menu apresentado no arranque e no comando de ajuda.
 * @property {string} [goodbyeMessage] Mensagem apresentada ao encerrar.
 * @property {(state: { exitRequested: boolean, calculations: number }) => void} [onExit] Libertação de recursos.
 * @property {boolean} [showHelpOnStart] Se o menu é impresso no arranque.
 */

/**
 * @typedef {object} SessionResult
 * @property {boolean} exitRequested Verdadeiro quando a sessão terminou por comando de encerramento.
 * @property {number} calculations Número de cálculos executados com sucesso.
 */

/**
 * Corre uma sessão interactiva até ao comando de encerramento ou EOF.
 *
 * @param {SessionOptions} options
 * @returns {Promise<SessionResult>}
 */
export async function runSession({
  lines,
  write = () => {},
  calculate,
  helpText = HELP_TEXT,
  goodbyeMessage = GOODBYE_MESSAGE,
  onExit,
  showHelpOnStart = true,
} = {}) {
  if (!lines || typeof lines[Symbol.asyncIterator] !== 'function') {
    throw new TypeError('runSession requer um iterável assíncrono de linhas (ex.: readline.Interface).');
  }

  /** @type {SessionResult} */
  const state = { exitRequested: false, calculations: 0 };

  if (showHelpOnStart) {
    write(helpText);
  }

  try {
    for await (const rawLine of lines) {
      const command = parseCommand(rawLine);

      if (command.type === COMMAND_TYPES.EXIT) {
        state.exitRequested = true;
        break;
      }

      if (command.type === COMMAND_TYPES.HELP) {
        write(helpText);
        continue;
      }

      if (command.type === COMMAND_TYPES.EMPTY) {
        write(EMPTY_INPUT_MESSAGE);
        continue;
      }

      if (typeof calculate !== 'function') {
        write(formatError(new Error('Nenhum handler de cálculo configurado.')));
        continue;
      }

      try {
        const result = await calculate({ name: command.name ?? '', args: command.args ?? [] });
        state.calculations += 1;
        write(formatResult(command, result));
      } catch (error) {
        write(formatError(error));
      }
    }
  } finally {
    if (typeof onExit === 'function') {
      onExit({ exitRequested: state.exitRequested, calculations: state.calculations });
    }
  }

  if (state.exitRequested) {
    write(goodbyeMessage);
  }

  return state;
}
