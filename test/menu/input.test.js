import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { describe, test } from 'node:test';

import { createMenuReader, nextIntent } from '../../src/menu/input.js';
import { IntentType } from '../../src/menu/parseChoice.js';

/**
 * Cria um fluxo de entrada a partir de linhas, como se fossem escritas no
 * terminal.
 *
 * @param {string[]} chunks
 * @returns {Readable}
 */
function readableFrom(chunks) {
  return Readable.from(chunks);
}

describe('createMenuReader', () => {
  test('lê linhas sequenciais e devolve null no fim da entrada', async () => {
    const reader = createMenuReader(readableFrom(['1\n', 'ajuda\n', 'sair\n']));

    assert.equal(await reader.readLine(), '1');
    assert.equal(await reader.readLine(), 'ajuda');
    assert.equal(await reader.readLine(), 'sair');
    assert.equal(await reader.readLine(), null);
    assert.equal(await reader.readLine(), null);

    reader.close();
  });

  test('devolve a última linha quando não termina com mudança de linha', async () => {
    const reader = createMenuReader(readableFrom(['3']));
    assert.equal(await reader.readLine(), '3');
    assert.equal(await reader.readLine(), null);
    reader.close();
  });

  test('preserva linhas vazias para que o parsing as valide', async () => {
    const reader = createMenuReader(readableFrom(['\n\n6\n']));
    assert.equal(await reader.readLine(), '');
    assert.equal(await reader.readLine(), '');
    assert.equal(await reader.readLine(), '6');
    reader.close();
  });

  test('após close devolve null sem bloquear', async () => {
    const reader = createMenuReader(readableFrom(['1\n', '2\n']));
    reader.close();
    assert.equal(await reader.readLine(), null);
  });

  test('um erro do fluxo é tratado como fim de entrada, sem excepção', async () => {
    const faulty = new Readable({
      read() {
        this.destroy(new Error('falha simulada no stdin'));
      },
    });

    const reader = createMenuReader(faulty);
    assert.equal(await reader.readLine(), null);
    assert.equal(await reader.readLine(), null);
    reader.close();
  });
});

describe('nextIntent', () => {
  test('encaminha cada linha para a intenção correspondente', async () => {
    const reader = createMenuReader(readableFrom(['1\n', 'ajuda\n', 'xyz\n', 'EOF-ish\n', 'sair\n']));

    const first = await nextIntent(reader);
    assert.equal(first?.type, IntentType.OPERATION);
    assert.equal(first?.operationId, 1);

    const second = await nextIntent(reader);
    assert.equal(second?.type, IntentType.HELP);

    const third = await nextIntent(reader);
    assert.equal(third?.type, IntentType.ERROR);
    assert.equal(third?.code, 'NOT_A_NUMBER');

    const fourth = await nextIntent(reader);
    assert.equal(fourth?.type, IntentType.ERROR);

    const fifth = await nextIntent(reader);
    assert.equal(fifth?.type, IntentType.EXIT);

    assert.equal(await nextIntent(reader), null);
    reader.close();
  });

  test('devolve null quando não existe entrada (EOF imediato)', async () => {
    const reader = createMenuReader(readableFrom([]));
    assert.equal(await nextIntent(reader), null);
    reader.close();
  });
});
