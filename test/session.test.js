import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { EMPTY_INPUT_MESSAGE, EXIT_REASON, INPUT_PROMPT, runSession } from '../src/cli/session.js';

/**
 * IO falso e determinístico: devolve as linhas fornecidas e, no fim, `null`
 * (EOF). `close` regista se os recursos foram libertados.
 */
function createFakeIo(lines, { failOnRead = null } = {}) {
  const queue = [...lines];
  const output = [];
  let closed = false;
  let reads = 0;

  return {
    output,
    get closed() {
      return closed;
    },
    get reads() {
      return reads;
    },
    get pending() {
      return queue.length;
    },
    write(text) {
      output.push(text);
    },
    writeLine(text) {
      output.push(`${text}\n`);
    },
    async readLine() {
      reads += 1;
      if (failOnRead && reads === failOnRead) throw failOnRead === true ? new Error('stdin fechado') : failOnRead;
      return queue.length > 0 ? queue.shift() : null;
    },
    close() {
      closed = true;
    },
  };
}

/** Processador falso: isola o loop das responsabilidades de parsing/encerramento. */
function createFakeProcessor() {
  const evaluated = [];
  return {
    evaluated,
    helpText: () => 'AJUDA: 2 + 3 | sair',
    isExitCommand: (input) => ['sair', 'exit', 'quit'].includes(input.toLowerCase()),
    isHelpCommand: (input) => ['ajuda', 'help'].includes(input.toLowerCase()),
    evaluate(input) {
      evaluated.push(input);
      if (input === 'boom') throw new Error('falha de execução');
      return `${input} = ok`;
    },
    formatError: (error) => `ERRO: ${error.message}`,
    farewellText: () => 'ADEUS',
  };
}

const lines = (io) => io.output.filter((entry) => entry.endsWith('\n')).map((entry) => entry.trimEnd());

describe('runSession — arranque', () => {
  it('apresenta o menu/ajuda antes de pedir o primeiro comando', async () => {
    const io = createFakeIo([]);
    await runSession({ io, processor: createFakeProcessor() });

    assert.equal(lines(io)[0], 'AJUDA: 2 + 3 | sair');
    assert.ok(io.output.includes(INPUT_PROMPT));
  });
});

describe('runSession — cálculo e estado de espera', () => {
  it('imprime o resultado e volta ao estado de espera', async () => {
    const io = createFakeIo(['2 + 3']);
    const result = await runSession({ io, processor: createFakeProcessor() });

    assert.deepEqual(lines(io), ['AJUDA: 2 + 3 | sair', '2 + 3 = ok', 'ADEUS']);
    assert.equal(result.calculations, 1);
    assert.equal(result.exitReason, EXIT_REASON.END_OF_INPUT);
  });

  it('executa três cálculos consecutivos numa única sessão', async () => {
    const io = createFakeIo(['2 + 3', '10 / 2', '7 * 6']);
    const result = await runSession({ io, processor: createFakeProcessor() });

    assert.deepEqual(lines(io), [
      'AJUDA: 2 + 3 | sair',
      '2 + 3 = ok',
      '10 / 2 = ok',
      '7 * 6 = ok',
      'ADEUS',
    ]);
    assert.equal(result.calculations, 3);
  });

  it('permanece ativa depois de cada resultado (um prompt por comando)', async () => {
    const io = createFakeIo(['1 + 1', '2 + 2']);
    await runSession({ io, processor: createFakeProcessor() });

    const prompts = io.output.filter((entry) => entry === INPUT_PROMPT).length;
    assert.equal(prompts, 3, 'prompt inicial + um por cada comando + um antes do EOF');
  });
});

describe('runSession — erros não interrompem a sessão', () => {
  it('reporta o erro e continua a aceitar comandos', async () => {
    const processor = createFakeProcessor();
    const io = createFakeIo(['boom', '2 + 3']);
    const result = await runSession({ io, processor });

    assert.deepEqual(lines(io), ['AJUDA: 2 + 3 | sair', 'ERRO: falha de execução', '2 + 3 = ok', 'ADEUS']);
    assert.equal(result.errors, 1);
    assert.equal(result.calculations, 1);
    assert.deepEqual(processor.evaluated, ['boom', '2 + 3']);
  });

  it('não termina a sessão quando o processador não sabe formatar o erro', async () => {
    const processor = {
      ...createFakeProcessor(),
      formatError: () => {
        throw new Error('falha ao formatar');
      },
    };
    const io = createFakeIo(['boom', '2 + 3']);

    const result = await runSession({ io, processor });

    assert.equal(result.exitCode, 0);
    assert.match(lines(io).join('\n'), /Erro: falha de execução/);
    assert.equal(result.calculations, 1);
  });

  it('sobrevive a uma falha do canal de input terminando de forma controlada', async () => {
    const io = createFakeIo(['2 + 3'], { failOnRead: 2 });
    const result = await runSession({ io, processor: createFakeProcessor() });

    assert.equal(result.exitCode, 0);
    assert.equal(result.calculations, 1);
    assert.equal(lines(io).at(-1), 'ADEUS');
  });
});

describe('runSession — entrada vazia', () => {
  it('informa entrada vazia, não calcula e continua à espera', async () => {
    const processor = createFakeProcessor();
    const io = createFakeIo(['', '    ', '\t', '2 + 3']);
    const result = await runSession({ io, processor });

    assert.deepEqual(lines(io), [
      'AJUDA: 2 + 3 | sair',
      EMPTY_INPUT_MESSAGE,
      EMPTY_INPUT_MESSAGE,
      EMPTY_INPUT_MESSAGE,
      '2 + 3 = ok',
      'ADEUS',
    ]);
    assert.deepEqual(processor.evaluated, ['2 + 3']);
    assert.equal(result.calculations, 1);
  });
});

describe('runSession — encerramento controlado', () => {
  for (const command of ['sair', 'exit', 'quit', '  sair  ']) {
    it(`encerra com "${command}", apresenta despedida e código 0`, async () => {
      const processor = createFakeProcessor();
      const io = createFakeIo(['2 + 3', command, '9 + 9']);
      const result = await runSession({ io, processor });

      assert.equal(result.exitCode, 0);
      assert.equal(result.exitReason, EXIT_REASON.EXIT_COMMAND);
      assert.equal(lines(io).at(-1), 'ADEUS');
      assert.deepEqual(processor.evaluated, ['2 + 3'], 'não processa comandos após o encerramento');
      assert.equal(result.calculations, 1);
    });
  }

  it('repete o menu com o comando de ajuda sem contar como cálculo', async () => {
    const processor = createFakeProcessor();
    const io = createFakeIo(['ajuda', 'sair']);
    const result = await runSession({ io, processor });

    assert.deepEqual(lines(io), ['AJUDA: 2 + 3 | sair', 'AJUDA: 2 + 3 | sair', 'ADEUS']);
    assert.equal(result.calculations, 0);
    assert.deepEqual(processor.evaluated, []);
  });
});

describe('runSession — contrato de IO', () => {
  it('rejeita um io sem readLine/writeLine', async () => {
    await assert.rejects(() => runSession({ io: {}, processor: createFakeProcessor() }), TypeError);
  });

  it('rejeita um processador sem helpText/evaluate', async () => {
    await assert.rejects(() => runSession({ io: createFakeIo([]), processor: {} }), TypeError);
  });
});
