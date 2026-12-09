import { toUserMessage } from '../domain/error-messages.js';
import { formatNumber } from '../domain/number-format.js';
import { evaluate } from '../domain/operations.js';
import { parseExpression } from '../parser/expression-parser.js';

/** Comando que termina a aplicação. */
export const EXIT_COMMAND = 'sair';

/** Código de saída do processo em terminação limpa (comando de saída ou EOF). */
export const EXIT_CODE = 0;

/** Texto apresentado ao arrancar. */
export const WELCOME_MESSAGE =
  'Calculadora: introduza <número> <operador> <número> (ex.: 2 + 3). Escreva "sair" para terminar.';

/** Texto apresentado quando o utilizador escreve o comando de saída. */
export const FAREWELL_MESSAGE = 'Aplicação terminada. Até à próxima.';

/** Texto apresentado quando a entrada termina (EOF / Ctrl+D). */
export const EOF_MESSAGE = 'Fim de entrada detetado (EOF). Aplicação terminada.';

/** Ações possíveis de uma iteração da sessão. */
export const SessionAction = Object.freeze({
  RESULT: 'result',
  ERROR: 'error',
  EMPTY: 'empty',
  EXIT: 'exit',
});

/**
 * Uma iteração da conversa: interpreta a linha e devolve o que mostrar.
 *
 * Puro e sem I/O: a consola (`console-app.js`) é o único adaptador que lê e
 * escreve, o que torna o ciclo trivial de testar.
 */
export function createSession() {
  return { handleLine };
}

/**
 * @param {string} rawLine
 * @returns {{
 *   action: string,
 *   messages: string[],
 *   value?: number,
 *   error?: import('../domain/errors.js').CalculatorError,
 * }}
 */
function handleLine(rawLine) {
  const input = typeof rawLine === 'string' ? rawLine.trim() : '';

  if (input === '') {
    return { action: SessionAction.EMPTY, messages: [] };
  }

  if (input.toLowerCase() === EXIT_COMMAND) {
    return { action: SessionAction.EXIT, messages: [FAREWELL_MESSAGE] };
  }

  const parsed = parseExpression(input);
  if (!parsed.ok) {
    return {
      action: SessionAction.ERROR,
      messages: [toUserMessage(parsed.error)],
      error: parsed.error,
    };
  }

  const computed = evaluate(parsed.value);
  if (!computed.ok) {
    return {
      action: SessionAction.ERROR,
      messages: [toUserMessage(computed.error)],
      error: computed.error,
    };
  }

  return {
    action: SessionAction.RESULT,
    messages: [formatNumber(computed.value)],
    value: computed.value,
  };
}
