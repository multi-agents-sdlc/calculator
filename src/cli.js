/**
 * Adaptador de transporte: liga a sessão a stdin/stdout.
 *
 * Funciona com entrada canalizada (sem TTY) e com TTY real; em ambos os casos
 * o código de saída reflete o último comando que falhou.
 */

import { createInterface } from 'node:readline';
import { Session } from './session.js';

/**
 * Executa a sessão sobre os streams indicados.
 *
 * @param {{
 *   input?: NodeJS.ReadableStream & { isTTY?: boolean },
 *   output?: NodeJS.WritableStream,
 *   sessao?: Session,
 *   prompt?: string,
 * }} [opcoes]
 * @returns {Promise<{ codigoSaida: number }>}
 */
export function executarSessao({ input, output, sessao = new Session(), prompt = '> ' } = {}) {
  const entrada = input ?? process.stdin;
  const saida = output ?? process.stdout;
  const interativo = Boolean(entrada.isTTY);

  return new Promise((resolve) => {
    const rl = createInterface({ input: entrada, crlfDelay: Infinity, terminal: false });
    let codigoFinal = 0;
    let terminado = false;

    if (interativo) {
      saida.write(prompt);
    }

    rl.on('line', (linha) => {
      if (terminado) {
        // Entrada já em buffer depois de `sair` não deve ser processada.
        return;
      }

      const resultado = sessao.processar(linha);

      if (resultado.saida !== '') {
        saida.write(`${resultado.saida}\n`);
      }
      if (resultado.codigoSaida !== 0) {
        codigoFinal = resultado.codigoSaida;
      }

      if (resultado.terminar) {
        terminado = true;
        rl.close();
        return;
      }
      if (interativo) {
        saida.write(prompt);
      }
    });

    rl.on('close', () => {
      resolve({ codigoSaida: codigoFinal });
    });
  });
}

export default executarSessao;
