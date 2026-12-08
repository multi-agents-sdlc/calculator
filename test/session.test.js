import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createCalculatorSession } from '../src/calculator.js';

describe('sessão da calculadora', () => {
  it('continua disponível depois de um erro de entrada', () => {
    const session = createCalculatorSession();

    const invalid = session.submit('abc + 2');
    assert.equal(invalid.ok, false);

    const valid = session.submit('7 + 3');
    assert.deepEqual(valid, { ok: true, value: 10 });
  });

  it('continua disponível depois de uma divisão por zero', () => {
    const session = createCalculatorSession();

    assert.equal(session.submit('5 / 0').ok, false);
    assert.deepEqual(session.submit('10 - 4'), { ok: true, value: 6 });
  });

  it('não acumula estado entre expressões inválidas repetidas', () => {
    const session = createCalculatorSession();

    const first = session.submit('5 $ 3');
    const second = session.submit('5 $ 3');

    assert.deepEqual(first, second);
    assert.deepEqual(first, {
      ok: false,
      error: {
        code: 'INVALID_OPERATOR',
        message: "Operador inválido: '$' não é suportado. Operadores válidos: + - * /",
        position: 2,
        operator: '$',
      },
    });
  });

  it('a mesma expressão válida devolve o mesmo resultado em submissões repetidas', () => {
    const session = createCalculatorSession();

    const results = [1, 2, 3].map(() => session.submit('7 + 3'));
    assert.deepEqual(results, [
      { ok: true, value: 10 },
      { ok: true, value: 10 },
      { ok: true, value: 10 },
    ]);
  });

  it('sessões independentes não partilham estado', () => {
    const first = createCalculatorSession();
    const second = createCalculatorSession();

    first.submit('abc');
    assert.deepEqual(second.submit('2 * 3'), { ok: true, value: 6 });
  });

  it('expõe apenas a operação de submissão (sessão imutável)', () => {
    const session = createCalculatorSession();
    assert.ok(Object.isFrozen(session));
    assert.deepEqual(Object.keys(session), ['submit']);
  });
});
