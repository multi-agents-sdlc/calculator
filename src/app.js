import {
  EXIT_COMMAND,
  MESSAGES,
} from './messages.js';
import { notImplementedExpression } from './expression.js';

/** Código de saída devolvido quando a aplicação termina de forma normal. */
export const EXIT_CODE_OK = 0;

/**
 * @typedef {object} CalculatorAppOptions
 * @property {(text: string) => void} write
 *   Saída de texto da aplicação (injetada para permitir testes determinísticos).
 * @property {import('./expression.js').ExpressionHandler} [handleExpression]
 *   Tratamento de uma linha de expressão. Nesta tarefa é um stub; tarefas
 *   seguintes injetam aqui o parsing e o cálculo.
 */

/**
 * Cria a aplicação de consola: mensagem inicial, prompt e ciclo de interação.
 *
 * A aplicação não lê diretamente do stdin nem escreve diretamente no stdout —
 * recebe a função de escrita e é alimentada linha a linha. Assim o ciclo de
 * interação é testável sem processos nem TTY, e o transporte (readline) fica
 * isolado no ponto de entrada (`src/index.js`).
 *
 * @param {CalculatorAppOptions} options
 */
export function createCalculatorApp({
  write,
  handleExpression = notImplementedExpression,
}) {
  if (typeof write !== 'function') {
    throw new TypeError('createCalculatorApp requer uma função "write".');
  }
  if (typeof handleExpression !== 'function') {
    throw new TypeError('createCalculatorApp requer uma função "handleExpression".');
  }

  let stopped = false;
  /** @type {(code: number) => void} */
  let resolveCompletion = () => {};
  /** Resolve com o código de saída quando a aplicação termina. */
  const completion = new Promise((resolve) => {
    resolveCompletion = resolve;
  });

  function prompt() {
    write(MESSAGES.prompt);
  }

  /** Apresenta a mensagem inicial e o primeiro prompt. */
  function start() {
    write(MESSAGES.welcome);
    prompt();
  }

  /**
   * Termina a aplicação de forma idempotente e resolve `completion` com 0.
   */
  function stop() {
    if (stopped) {
      return;
    }
    stopped = true;
    write(MESSAGES.farewell);
    resolveCompletion(EXIT_CODE_OK);
  }

  /**
   * Processa uma linha introduzida pelo utilizador.
   *
   * Linhas vazias são ignoradas, o comando de saída termina a aplicação e as
   * restantes linhas são delegadas em `handleExpression`. Um erro inesperado no
   * handler é apresentado ao utilizador sem terminar a aplicação.
   *
   * @param {string} rawLine
   */
  function handleLine(rawLine) {
    if (stopped) {
      return;
    }

    const line = String(rawLine ?? '').trim();

    if (line === '') {
      prompt();
      return;
    }

    if (line.toLowerCase() === EXIT_COMMAND) {
      stop();
      return;
    }

    try {
      const message = handleExpression(line);
      if (message) {
        write(`${message}\n`);
      }
    } catch {
      write(`${MESSAGES.unexpectedError}\n`);
    }

    if (!stopped) {
      prompt();
    }
  }

  return {
    /** @type {() => void} */
    start,
    /** @type {() => void} */
    stop,
    /** @type {(line: string) => void} */
    handleLine,
    /** Promise que resolve com o código de saída quando a aplicação termina. */
    completion,
    /** Indica se a aplicação já foi terminada. */
    get isStopped() {
      return stopped;
    },
  };
}
