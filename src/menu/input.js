/**
 * Leitura da escolha do utilizador a partir de um fluxo de entrada de texto.
 *
 * A leitura é a única parte do fluxo com I/O: mantém-se separada do parsing
 * para que a validação seja testável sem terminal e para que o fim da entrada
 * (EOF) seja tratado como um encerramento controlado e não como um erro.
 */

import { createInterface } from 'node:readline';

import { parseMenuChoice } from './parseChoice.js';

/**
 * @typedef {object} MenuReader
 * @property {() => Promise<string | null>} readLine Lê a linha seguinte; `null` em EOF/fecho.
 * @property {() => void} close Liberta o fluxo subjacente.
 */

/**
 * Cria um leitor de linhas sobre um fluxo de entrada (por omissão, `process.stdin`).
 *
 * Fechos inesperados do fluxo são reportados como `null`, tal como o EOF, para
 * que o chamador possa encerrar a sessão sem apresentar stack trace.
 *
 * @param {import('node:stream').Readable} [source]
 * @returns {MenuReader}
 */
export function createMenuReader(source = process.stdin) {
  const readline = createInterface({
    input: source,
    crlfDelay: Infinity,
    terminal: false,
  });
  const iterator = readline[Symbol.asyncIterator]();
  let closed = false;

  // Uma falha do fluxo é tratada como fim de entrada: o ciclo principal encerra
  // sem propagar stack trace ao utilizador. O listener evita também que o
  // evento 'error' fique sem tratamento.
  readline.on('error', () => {
    closed = true;
  });

  return {
    async readLine() {
      if (closed) return null;
      try {
        const { value, done } = await iterator.next();
        if (done || typeof value !== 'string') return null;
        return value;
      } catch {
        closed = true;
        return null;
      }
    },
    close() {
      if (closed) return;
      closed = true;
      readline.close();
    },
  };
}

/**
 * Lê a linha seguinte e devolve a intenção normalizada correspondente.
 *
 * @param {MenuReader} reader
 * @param {Parameters<typeof parseMenuChoice>[1]} [options]
 * @returns {Promise<import('./parseChoice.js').MenuIntent | null>} `null` quando a entrada termina (EOF).
 */
export async function nextIntent(reader, options) {
  const line = await reader.readLine();
  if (line === null) return null;
  return parseMenuChoice(line, options);
}
