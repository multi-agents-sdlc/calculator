import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { ERROR_CODES } from '../src/domain/errors.js';
import { EXPECTED_INPUT_FORMAT, messageForError } from '../src/domain/messages.js';

describe('mensagens: mapeamento erro -> mensagem de utilizador', () => {
  test('todos os codigos de erro de dominio tem mensagem propria', () => {
    for (const code of Object.values(ERROR_CODES)) {
      const message = messageForError(code);

      assert.equal(typeof message, 'string');
      assert.ok(message.length > 0, `mensagem vazia para ${code}`);
      assert.match(message, /^Erro:/);
    }
  });

  test('divisao por zero explica que nao e permitida', () => {
    const message = messageForError(ERROR_CODES.DIVISION_BY_ZERO);

    assert.match(message, /divisão por zero/i);
    assert.match(message, /não é permitida/i);
    assert.doesNotMatch(message, /\bNaN\b|Infinity/);
  });

  test('entradas invalidas indicam o formato esperado', () => {
    for (const code of [
      ERROR_CODES.INVALID_FORMAT,
      ERROR_CODES.INVALID_NUMBER,
      ERROR_CODES.UNKNOWN_OPERATOR,
    ]) {
      const message = messageForError(code);

      assert.ok(
        message.includes(EXPECTED_INPUT_FORMAT),
        `mensagem de ${code} sem o formato esperado: ${message}`,
      );
    }
  });

  test('codigo desconhecido devolve mensagem generica e segura', () => {
    const message = messageForError('ALGO_INESPERADO');

    assert.ok(message.includes(EXPECTED_INPUT_FORMAT));
    assert.equal(messageForError(undefined).length > 0, true);
  });
});
