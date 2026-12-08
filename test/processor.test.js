import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createCommandProcessor } from '../src/cli/processor.js';
import { runSession } from '../src/cli/session.js';

/** Sessão completa com o processador real, para validar o comportamento ponta-a-ponta. */
async function runWith(inputs) {
  const queue = [...inputs];
  const output = [];
  const io = {
    write: (text) => output.push(text),
    writeLine: (text) => output.push(`${text}\n`),
    readLine: async () => (queue.length > 0 ? queue.shift() : null),
  };
  const result = await runSession({ io, processor: createCommandProcessor() });
  const transcript = output.filter((entry) => entry.endsWith('\n')).map((entry) => entry.trimEnd());
  return { result, transcript, output };
}

describe('processador por omissão — menu', () => {
  it('lista operações, sintaxe e comando de encerramento', () => {
    const help = createCommandProcessor().helpText();

    assert.match(help, /Sintaxe: <número> <operador> <número>/);
    for (const operator of ['+', '-', '*', '/']) {
      assert.ok(help.includes(operator), `menu deve listar o operador ${operator}`);
    }
    for (const command of ['sair', 'exit', 'quit']) {
      assert.ok(help.includes(command), `menu deve listar o comando ${command}`);
    }
  });
});

describe('sessão ponta-a-ponta', () => {
  it('calcula três operações consecutivas e encerra com "sair"', async () => {
    const { result, transcript } = await runWith(['2 + 3', '10 / 4', '6 * 5', 'sair']);

    assert.deepEqual(transcript.slice(1), ['2 + 3 = 5', '10 / 4 = 2.5', '6 * 5 = 30', 'Sessão terminada. Até à próxima!']);
    assert.equal(result.exitCode, 0);
    assert.equal(result.calculations, 3);
    assert.equal(result.exitReason, 'exit-command');
  });

  it('aceita `x` e `÷` como operadores', async () => {
    const { transcript } = await runWith(['3 x 4', '9 ÷ 3', 'exit']);

    assert.equal(transcript[1], '3 x 4 = 12');
    assert.equal(transcript[2], '9 ÷ 3 = 3');
  });

  it('reporta comando inválido e mantém a sessão ativa', async () => {
    const { result, transcript } = await runWith(['2 ++ 3', 'abc', '2 + 3', 'quit']);

    assert.match(transcript[1], /^Erro: Comando inválido/);
    assert.match(transcript[2], /^Erro: Comando inválido/);
    assert.equal(transcript[3], '2 + 3 = 5');
    assert.equal(result.errors, 2);
    assert.equal(result.calculations, 1);
    assert.equal(result.exitReason, 'exit-command');
  });

  it('reporta divisão por zero sem terminar a sessão', async () => {
    const { result, transcript } = await runWith(['8 / 0', '8 / 2', 'sair']);

    assert.equal(transcript[1], 'Erro: Divisão por zero não é permitida.');
    assert.equal(transcript[2], '8 / 2 = 4');
    assert.equal(result.errors, 1);
  });

  it('informa entrada vazia e continua', async () => {
    const { result, transcript } = await runWith(['   ', '1 + 1']);

    assert.match(transcript[1], /^Entrada vazia/);
    assert.equal(transcript[2], '1 + 1 = 2');
    assert.equal(result.calculations, 1);
    assert.equal(result.exitReason, 'end-of-input');
  });

  it('sem comando de encerramento termina com código 0 no fim do input', async () => {
    const { result, transcript } = await runWith(['5 - 2']);

    assert.equal(result.exitCode, 0);
    assert.equal(result.exitReason, 'end-of-input');
    assert.equal(transcript.at(-1), 'Sessão terminada. Até à próxima!');
  });
});
