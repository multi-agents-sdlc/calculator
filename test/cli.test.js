import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { describe, it } from 'node:test';

import { PROMPT, SESSION_CLOSED_MESSAGE, startCli } from '../src/cli.js';
import { EMPTY_HISTORY_MESSAGE, HISTORY_DISPLAY_LIMIT } from '../src/history.js';
import { CalculationSession } from '../src/session.js';

/**
 * Arranca a CLI com streams em memória.
 *
 * @param {CalculationSession} session
 */
function createHarness(session) {
  const input = new PassThrough();
  const output = new PassThrough();
  let text = '';
  output.on('data', (chunk) => {
    text += chunk.toString();
  });

  return {
    input,
    done: startCli({ input, output, session }),
    text: () => text,
  };
}

/** @param {import('node:stream').PassThrough} stream */
async function flush(stream) {
  await new Promise((resolve) => setImmediate(resolve));
}

describe('CLI — consulta de histórico em casos-limite', () => {
  it('imprime mensagem de histórico vazio e volta a aceitar cálculos', async () => {
    const harness = createHarness(new CalculationSession());

    harness.input.write('/history\n');
    harness.input.write('7*6\n');
    harness.input.end();
    await harness.done;
    await flush(harness.input);

    const printed = harness.text();
    assert.ok(printed.includes(EMPTY_HISTORY_MESSAGE));
    assert.ok(printed.includes('7*6 = 42'));
    assert.ok(printed.includes(SESSION_CLOSED_MESSAGE));
    // prompt inicial + prompt após cada linha processada
    assert.ok(printed.split(PROMPT).length - 1 >= 3);
    assert.doesNotMatch(printed, /\n\s+at\s/); // sem stack traces
  });

  it('indica o total quando o histórico excede o limite de apresentação', async () => {
    const session = new CalculationSession();
    for (let index = 1; index <= HISTORY_DISPLAY_LIMIT + 1; index += 1) {
      session.execute(`${index}+1`);
    }

    const harness = createHarness(session);
    harness.input.write('/history\n');
    harness.input.end();
    await harness.done;
    await flush(harness.input);

    const printed = harness.text();
    assert.ok(
      printed.includes(
        `Total de cálculos registados nesta sessão: ${HISTORY_DISPLAY_LIMIT + 1} (a mostrar os ${HISTORY_DISPLAY_LIMIT} mais recentes).`,
      ),
    );
    assert.ok(printed.includes('1. 1+1 = 2') === false);
  });
});
