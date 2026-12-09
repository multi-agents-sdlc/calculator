import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  EOF_MESSAGE,
  EXIT_CODE,
  EXIT_COMMAND,
  FAREWELL_MESSAGE,
  SessionAction,
  WELCOME_MESSAGE,
  createSession,
} from '../src/console/calculator-session.js';
import { runConsole } from '../src/console/console-app.js';
import {
  DIVISION_BY_ZERO_MESSAGE,
  INVALID_INPUT_MESSAGE,
} from '../src/domain/error-messages.js';

/**
 * Corre o ciclo de consola com uma lista de linhas e devolve as mensagens
 * apresentadas ao utilizador e o código de saída.
 *
 * @param {string[]} lines
 */
async function runLines(lines) {
  const output = [];
  const exitCode = await runConsole({ input: lines, output: (message) => output.push(message) });
  return { output, exitCode };
}

/** Remove o banner inicial para comparar apenas a conversa. */
function conversation(output) {
  return output.slice(1);
}

describe('ciclo de consola (integração)', () => {
  it('apresenta o banner e o resultado das quatro operações, ficando disponível para novos cálculos', async () => {
    const { output, exitCode } = await runLines([
      '2 + 3',
      '10 - 4',
      '6 * 7',
      '9 / 3',
      EXIT_COMMAND,
    ]);

    assert.equal(output[0], WELCOME_MESSAGE);
    assert.deepEqual(conversation(output), ['5', '6', '42', '3', FAREWELL_MESSAGE]);
    assert.equal(exitCode, 0);
  });

  it('respeita a ordem: cálculo com sucesso, iteração com erro de formato, depois "sair" (código 0)', async () => {
    const { output, exitCode } = await runLines(['2 + 3', 'abc + 2', EXIT_COMMAND]);

    assert.deepEqual(output, [
      WELCOME_MESSAGE,
      '5',
      INVALID_INPUT_MESSAGE,
      FAREWELL_MESSAGE,
    ]);
    assert.equal(exitCode, 0);

    // O erro vem depois do resultado e antes da despedida.
    assert.ok(output.indexOf('5') < output.indexOf(INVALID_INPUT_MESSAGE));
    assert.ok(output.indexOf(INVALID_INPUT_MESSAGE) < output.indexOf(FAREWELL_MESSAGE));
  });

  it('mantém a aplicação ativa após divisão por zero e aceita o cálculo seguinte', async () => {
    const { output, exitCode } = await runLines(['5 / 0', '9 / 3', EXIT_COMMAND]);

    assert.deepEqual(output, [
      WELCOME_MESSAGE,
      DIVISION_BY_ZERO_MESSAGE,
      '3',
      FAREWELL_MESSAGE,
    ]);
    assert.equal(exitCode, 0);
    assert.ok(
      !output.includes('0') && !output.includes('Infinity'),
      'divisão por zero não pode produzir resultado numérico',
    );
  });

  it('apresenta decimais e negativos conforme os critérios da User Story', async () => {
    const { output } = await runLines(['7.5 / 2', '-5 + 2', EXIT_COMMAND]);
    assert.deepEqual(conversation(output), ['3.75', '-3', FAREWELL_MESSAGE]);
  });

  it('ignora linhas vazias sem ruído na saída', async () => {
    const { output, exitCode } = await runLines(['', '   ', '2 + 3', '', EXIT_COMMAND]);
    assert.deepEqual(conversation(output), ['5', FAREWELL_MESSAGE]);
    assert.equal(exitCode, 0);
  });

  it('termina com código 0 em EOF, depois de calcular', async () => {
    const { output, exitCode } = await runLines(['4 * 6']);
    assert.deepEqual(conversation(output), ['24', EOF_MESSAGE]);
    assert.equal(exitCode, EXIT_CODE);
    assert.equal(exitCode, 0);
  });

  it('termina com código 0 em EOF imediato (entrada vazia)', async () => {
    const { output, exitCode } = await runLines([]);
    assert.deepEqual(output, [WELCOME_MESSAGE, EOF_MESSAGE]);
    assert.equal(exitCode, 0);
  });

  it('aceita o comando de saída sem distinguir maiúsculas/minúsculas', async () => {
    const { output, exitCode } = await runLines(['2 + 3', 'SAIR']);
    assert.deepEqual(conversation(output), ['5', FAREWELL_MESSAGE]);
    assert.equal(exitCode, 0);
  });

  it('aceita entrada como string multilinha (mesmo contrato que o stdin)', async () => {
    const output = [];
    const exitCode = await runConsole({
      input: '2 + 3\n6 * 7\nsair\n',
      output: (message) => output.push(message),
    });
    assert.deepEqual(conversation(output), ['5', '42', FAREWELL_MESSAGE]);
    assert.equal(exitCode, 0);
  });

  it('não escreve prompts quando não há callback de prompt (modo não interativo)', async () => {
    const prompts = [];
    const output = [];
    await runConsole({
      input: ['2 + 3', EXIT_COMMAND],
      output: (message) => output.push(message),
      promptOutput: (prompt) => prompts.push(prompt),
      prompt: '> ',
    });
    assert.deepEqual(prompts, ['> ', '> ']);
    assert.ok(!output.includes('> '), 'o prompt não pode poluir a saída de resultados');
  });
});

describe('sessão: uma iteração de cada vez', () => {
  it('devolve resultado formatado e valor no sucesso', () => {
    const outcome = createSession().handleLine('7.5 / 2');
    assert.equal(outcome.action, SessionAction.RESULT);
    assert.deepEqual(outcome.messages, ['3.75']);
    assert.equal(outcome.value, 3.75);
  });

  it('devolve erro de domínio sem valor calculado na divisão por zero', () => {
    const outcome = createSession().handleLine('5 / 0');
    assert.equal(outcome.action, SessionAction.ERROR);
    assert.deepEqual(outcome.messages, [DIVISION_BY_ZERO_MESSAGE]);
    assert.equal('value' in outcome, false);
    assert.equal(outcome.error.code, 'DIVISION_BY_ZERO');
  });

  it('devolve erro de formato sem valor calculado', () => {
    for (const input of ['abc + 2', '5 ^ 2', '5 +']) {
      const outcome = createSession().handleLine(input);
      assert.equal(outcome.action, SessionAction.ERROR, `falhou para "${input}"`);
      assert.deepEqual(outcome.messages, [INVALID_INPUT_MESSAGE]);
      assert.equal('value' in outcome, false);
    }
  });

  it('sinaliza saída no comando definido', () => {
    const outcome = createSession().handleLine(EXIT_COMMAND);
    assert.equal(outcome.action, SessionAction.EXIT);
    assert.deepEqual(outcome.messages, [FAREWELL_MESSAGE]);
  });

  it('ignora linhas vazias', () => {
    const outcome = createSession().handleLine('   ');
    assert.equal(outcome.action, SessionAction.EMPTY);
    assert.deepEqual(outcome.messages, []);
  });
});
