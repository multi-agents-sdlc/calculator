import assert from 'node:assert/strict';
import { Readable, Writable } from 'node:stream';
import { describe, it } from 'node:test';

import { createCalculatorApp } from '../src/menu.js';

/**
 * Corre a aplicação com linhas pré-definidas (simula teclado) e devolve o output.
 *
 * @param {string[]} lines
 */
async function runApp(lines) {
  const input = Readable.from(lines.map((line) => `${line}\n`));
  const chunks = [];
  const output = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(String(chunk));
      callback();
    },
  });

  const app = createCalculatorApp({ input, output });
  app.start();
  await app.done;

  return chunks.join('');
}

describe('aplicação de consola (integração com streams)', () => {
  it('executa uma adição a partir do menu e sai', async () => {
    const text = await runApp(['1', '2', '3', '5']);

    assert.match(text, /1\) Adição/);
    assert.match(text, /Resultado: 5/);
    assert.match(text, /Até breve/);
  });

  it('executa uma subtração a partir do menu e sai', async () => {
    const text = await runApp(['2', '7', '2', '5']);

    assert.match(text, /Resultado: 5/);
  });

  it('sobrevive a entradas inválidas na mesma sessão', async () => {
    const text = await runApp(['x', '1', 'abc', '2', '3', '5']);

    assert.match(text, /Erro: opção "x" inválida/);
    assert.match(text, /não é um número válido/);
    assert.match(text, /Resultado: 5/);
  });

  it('termina sem erro quando o input fecha antes de sair', async () => {
    const text = await runApp(['1', '2']);

    assert.match(text, /Segundo número/);
    assert.doesNotMatch(text, /Resultado:/);
  });
});
