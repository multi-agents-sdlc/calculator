import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { formatNumber } from '../src/domain/format.js';

describe('formatNumber: separador decimal consistente', () => {
  test('mostra decimais sem arredondar para inteiro', () => {
    assert.equal(formatNumber(3.75), '3.75');
    assert.equal(formatNumber(-1.5), '-1.5');
  });

  test('inteiros aparecem sem casas decimais', () => {
    assert.equal(formatNumber(5), '5');
    assert.equal(formatNumber(-3), '-3');
    assert.equal(formatNumber(42), '42');
  });

  test('remove ruido de ponto flutuante', () => {
    assert.equal(formatNumber(0.1 + 0.2), '0.3');
    assert.equal(formatNumber(1.1 * 3), '3.3');
  });

  test('usa "." e nunca virgula como separador decimal', () => {
    const formatted = formatNumber(7.5 / 2);

    assert.equal(formatted, '3.75');
    assert.equal(formatted.includes(','), false);
  });

  test('normaliza zero negativo', () => {
    assert.equal(formatNumber(-0), '0');
  });

  test('recusa valores nao finitos em vez de os mostrar', () => {
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, '3.75', undefined]) {
      assert.throws(() => formatNumber(value), TypeError);
    }
  });
});
