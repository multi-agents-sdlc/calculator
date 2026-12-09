import {
  EOF_MESSAGE,
  EXIT_CODE,
  SessionAction,
  createSession,
  WELCOME_MESSAGE,
} from './calculator-session.js';

export { EOF_MESSAGE, WELCOME_MESSAGE };

/**
 * Ciclo de consola, isolado de `process.stdin`/`process.stdout` para poder ser
 * testado de forma determinística: recebe linhas, devolve mensagens e o código
 * de saída.
 *
 * @param {{
 *   input: Iterable<string> | AsyncIterable<string> | string,
 *   output?: (message: string) => void,
 *   promptOutput?: (prompt: string) => void,
 *   prompt?: string,
 * }} options
 * @returns {Promise<number>} código de saída do processo (0 em sucesso/EOF/comando de saída).
 */
export async function runConsole({ input, output = () => {}, promptOutput = () => {}, prompt = '> ' } = /** @type {any} */ ({})) {
  output(WELCOME_MESSAGE);

  const session = createSession();
  const iterator = toLineIterator(input);

  while (true) {
    promptOutput(prompt);

    const { value, done } = await iterator.next();
    if (done) {
      output(EOF_MESSAGE);
      return EXIT_CODE;
    }

    const outcome = session.handleLine(value);
    if (outcome.action === SessionAction.EMPTY) {
      continue;
    }

    for (const message of outcome.messages) {
      output(message);
    }

    if (outcome.action === SessionAction.EXIT) {
      return EXIT_CODE;
    }
  }
}

/**
 * Normaliza a fonte de linhas: string (dividida por `\n`), iterável síncrono
 * (arrays nos testes) ou iterável assíncrono (readline em produção).
 *
 * @param {Iterable<string> | AsyncIterable<string> | string | undefined} input
 */
function toLineIterator(input) {
  if (typeof input === 'string') {
    return toAsyncIterator(input.split(/\r?\n/));
  }
  if (input && typeof (/** @type {any} */ (input)[Symbol.asyncIterator]) === 'function') {
    return /** @type {AsyncIterator<string>} */ (/** @type {any} */ (input)[Symbol.asyncIterator]());
  }
  if (input && typeof (/** @type {any} */ (input)[Symbol.iterator]) === 'function') {
    return toAsyncIterator(/** @type {Iterable<string>} */ (input));
  }
  throw new TypeError('runConsole espera uma string, um iterável ou um iterável assíncrono de linhas.');
}

/**
 * @param {Iterable<string>} iterable
 * @returns {AsyncIterator<string>}
 */
function toAsyncIterator(iterable) {
  const iterator = iterable[Symbol.iterator]();
  return {
    async next() {
      return iterator.next();
    },
  };
}
