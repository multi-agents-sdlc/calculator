import assert from 'node:assert/strict';
import { once } from 'node:events';
import { PassThrough } from 'node:stream';
import { describe, it } from 'node:test';

import { startCli } from '../src/cli.js';

/**
 * Executa o REPL com uma sequência de linhas e devolve tudo o que foi escrito.
 * @param {string[]} lines
 * @returns {Promise<string[]>}
 */
async function runCli(lines) {
  const input = new PassThrough();
  /** @type {string[]} */
  const chunks = [];
  const output = {
    write(chunk) {
      chunks.push(String(chunk));
      return true;
    },
  };

  const rl = startCli({ input, output });
  const closed = once(rl, 'close');

  for (const line of lines) {
    input.write(`${line}\n`);
  }
  input.end();
  await closed;

  return chunks.map((chunk) => chunk.trim()).filter((chunk) => chunk !== '');
}

describe('CLI — a sessão sobrevive a erros de entrada', () => {
  it('apresenta o erro e continua a aceitar expressões até ao fim do input', async () => {
    const output = await runCli(['abc + 2', '5 $ 3', '5 / 0', '7 + 3']);

    assert.equal(output[0], 'Calculadora — introduza uma expressão (ex.: 7 + 3). Ctrl+D para sair.');
    assert.equal(output[1], 'Entrada inválida: introduza apenas números (posição 0)');
    assert.equal(
      output[2],
      "Operador inválido: '$' não é suportado. Operadores válidos: + - * / (posição 2)",
    );
    assert.equal(output[3], 'Erro: divisão por zero não é permitida (posição 2)');
    assert.equal(output[4], 'Resultado: 10');
  });

  it('não imprime stack traces nas mensagens de erro', async () => {
    const output = await runCli(['abc', '']);

    for (const line of output) {
      assert.ok(!line.includes('at '), `linha não deve conter stack trace: ${line}`);
      assert.ok(!line.includes('Error:'), `linha não deve expor o tipo de erro: ${line}`);
    }
    assert.equal(output[2], 'Entrada inválida: introduza uma expressão');
  });
});
