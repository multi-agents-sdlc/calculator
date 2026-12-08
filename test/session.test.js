import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { GOODBYE_MESSAGE, EMPTY_INPUT_MESSAGE, HELP_TEXT } from '../src/cli/messages.js';
import { runSession } from '../src/cli/session.js';

/**
 * Cria um iterável assíncrono de linhas e registra se a leitura foi interrompida.
 *
 * @param {string[]} lines
 */
function createLines(lines) {
  const state = { consumed: 0, returned: false };

  const iterator = {
    async next() {
      if (state.consumed >= lines.length) return { done: true, value: undefined };
      const value = lines[state.consumed];
      state.consumed += 1;
      return { done: false, value };
    },
    async return() {
      state.returned = true;
      return { done: true, value: undefined };
    },
    [Symbol.asyncIterator]() {
      return this;
    },
  };

  return { lines: iterator, state };
}

/**
 * @param {string[]} lines
 * @param {Parameters<typeof runSession>[0]} [overrides]
 */
async function run(lines, overrides = {}) {
  const output = [];
  const source = createLines(lines);
  const exits = [];

  const result = await runSession({
    lines: source.lines,
    write: (line) => output.push(line),
    calculate: ({ name, args }) => `${name}:${args.join('+')}`,
    onExit: (state) => exits.push(state),
    ...overrides,
  });

  return { result, output, source, exits };
}

describe('runSession', () => {
  it('apresenta o menu de ajuda no arranque', async () => {
    const { output } = await run(['sair']);

    assert.equal(output[0], HELP_TEXT);
  });

  it('executa N cálculos consecutivos numa única execução e mantém a sessão activa', async () => {
    const { result, output, source } = await run(['soma 1 2', 'subtracao 5 3', 'multiplicacao 2 4', 'sair']);

    assert.deepEqual(
      output.filter((line) => line.startsWith('Resultado:')),
      ['Resultado: soma:1+2', 'Resultado: subtracao:5+3', 'Resultado: multiplicacao:2+4'],
    );
    assert.equal(result.calculations, 3);
    assert.equal(result.exitRequested, true);
    assert.equal(output.at(-1), GOODBYE_MESSAGE);
    assert.equal(source.state.consumed, 4);
  });

  it('termina no comando de encerramento sem executar cálculos adicionais nem novo menu', async () => {
    const { result, output, source } = await run(['soma 1 2', 'exit', 'soma 9 9', 'ajuda']);

    assert.equal(result.exitRequested, true);
    assert.equal(result.calculations, 1);
    assert.equal(output.at(-1), GOODBYE_MESSAGE);
    assert.equal(source.state.consumed, 2, 'não deve ler linhas após o comando de encerramento');
    assert.equal(source.state.returned, true, 'o iterável de linhas deve ser fechado');
    assert.equal(output.filter((line) => line === HELP_TEXT).length, 1, 'apenas o menu de arranque');
  });

  it('avisa sobre entrada vazia e continua à espera de novo comando', async () => {
    const { result, output } = await run(['', '    ', 'quit']);

    assert.deepEqual(output.filter((line) => line === EMPTY_INPUT_MESSAGE).length, 2);
    assert.equal(result.calculations, 0);
    assert.equal(result.exitRequested, true);
  });

  it('mostra erro claro e mantém a sessão activa quando o cálculo falha', async () => {
    const { result, output } = await run(['dividir 1 0', 'soma 2 2', 'sair'], {
      calculate: ({ name, args }) => {
        if (name === 'dividir') throw new Error('Não é possível dividir por zero.');
        return args.join('+');
      },
    });

    assert.ok(output.includes('Erro: Não é possível dividir por zero.'));
    assert.ok(output.includes('Resultado: 2+2'));
    assert.equal(result.calculations, 1, 'apenas o cálculo com sucesso conta');
    assert.equal(output.at(-1), GOODBYE_MESSAGE);
  });

  it('não termina a sessão quando o cálculo lança um erro não-Error', async () => {
    const { result, output } = await run(['soma 1 1', 'sair'], {
      calculate: () => {
        throw 'falha inesperada';
      },
    });

    assert.ok(output.includes('Erro: Não foi possível executar o comando.'));
    assert.equal(result.exitRequested, true);
  });

  it('liberta recursos exactamente uma vez ao encerrar', async () => {
    const { exits, result } = await run(['sair']);

    assert.equal(exits.length, 1);
    assert.deepEqual(exits[0], { exitRequested: true, calculations: 0 });
    assert.equal(result.exitRequested, true);
  });

  it('termina sem despedida quando o input fecha (EOF) sem comando de encerramento', async () => {
    const { result, output, exits } = await run(['soma 1 2']);

    assert.equal(result.exitRequested, false);
    assert.equal(result.calculations, 1);
    assert.ok(!output.includes(GOODBYE_MESSAGE));
    assert.equal(exits.length, 1);
  });

  it('rejeita um iterável de linhas inválido', async () => {
    await assert.rejects(() => runSession({ lines: null }), TypeError);
  });
});
