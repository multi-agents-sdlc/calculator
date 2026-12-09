import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  END_OF_INPUT_MESSAGE,
  EXIT_MESSAGE,
  runCalculator,
} from '../src/cli/calculatorCli.js';
import { MENU_OPTIONS } from '../src/cli/menu.js';

/**
 * IO scriptado: devolve respostas pré-definidas e captura toda a saída.
 *
 * @param {Array<string | null>} answers
 */
function createScriptedIO(answers) {
  const queue = [...answers];
  const lines = [];
  const prompts = [];

  return {
    io: {
      ask: async (prompt) => {
        prompts.push(prompt);
        if (queue.length === 0) {
          return null;
        }
        return queue.shift();
      },
      write: (line) => {
        lines.push(line);
      },
    },
    output: () => lines.join('\n'),
    prompts,
  };
}

describe('cli - menu', () => {
  it('apresenta as operações e a opção de saída ao arrancar', async () => {
    const { io, output } = createScriptedIO(['0']);

    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    const rendered = output();
    assert.match(rendered, /1 - Adição/);
    assert.match(rendered, /2 - Subtração/);
    assert.match(rendered, /3 - Multiplicação/);
    assert.match(rendered, /4 - Divisão/);
    assert.match(rendered, /0 - Sair/);
    assert.equal(MENU_OPTIONS.length, 5);
  });

  it('pede os dois operandos com rótulos explícitos', async () => {
    const { io, prompts } = createScriptedIO(['3', '4', '3', '0']);

    await runCalculator(io);

    assert.deepEqual(prompts.slice(0, 3), [
      'Escolha uma opção: ',
      'Primeiro número: ',
      'Segundo número: ',
    ]);
  });
});

describe('cli - operações válidas', () => {
  it('multiplicação 4 × 3 apresenta 12', async () => {
    const { io, output } = createScriptedIO(['3', '4', '3', '0']);

    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.match(output(), /Resultado: 12/);
  });

  it('divisão 8 ÷ 2 apresenta 4', async () => {
    const { io, output } = createScriptedIO(['4', '8', '2', '0']);

    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.match(output(), /Resultado: 4/);
  });
});

describe('cli - erros recuperáveis', () => {
  it('divisão por zero mostra erro claro e mantém a aplicação disponível', async () => {
    const { io, output } = createScriptedIO([
      '4', '8', '0', // divisão por zero -> erro
      '3', '6', '7', // aplicação continua: 6 × 7 = 42
      '0', // saída
    ]);

    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    const rendered = output();
    assert.match(rendered, /não é possível dividir por zero/i);
    assert.match(rendered, /Resultado: 42/);
    assert.ok(rendered.trimEnd().endsWith(EXIT_MESSAGE));
  });

  it('opção de menu inválida mostra erro e continua', async () => {
    const { io, output } = createScriptedIO(['9', '0']);

    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    const rendered = output();
    assert.match(rendered, /Opção inválida/);
    assert.match(rendered, /1, 2, 3, 4, 0/);
    assert.ok(rendered.trimEnd().endsWith(EXIT_MESSAGE));
  });

  it('operando inválido mostra erro compreensível sem terminar', async () => {
    const { io, output } = createScriptedIO(['3', 'abc', '4', '2', '9', '1', '0']);

    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    const rendered = output();
    assert.match(rendered, /Entrada inválida: "abc"/);
    assert.match(rendered, /Resultado: 8/, 'a aplicação deve continuar após o erro');
  });
});

describe('cli - saída', () => {
  it('termina sem erro ao escolher a opção de saída', async () => {
    const { io, output } = createScriptedIO(['0']);

    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.ok(output().trimEnd().endsWith(EXIT_MESSAGE));
  });

  it('termina sem erro quando a entrada é fechada', async () => {
    const { io, output } = createScriptedIO(['1']);

    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.match(output(), new RegExp(END_OF_INPUT_MESSAGE));
  });
});
