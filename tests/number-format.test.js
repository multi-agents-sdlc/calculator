import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DECIMAL_SEPARATOR, formatNumber } from '../src/domain/number-format.js';

describe('formatNumber', () => {
  it('apresenta inteiros sem casas decimais (AC "2 + 3" -> "5")', () => {
    assert.equal(formatNumber(5), '5');
    assert.equal(formatNumber(-3), '-3');
    assert.equal(formatNumber(42), '42');
  });

  it('preserva decimais sem arredondar para inteiro (AC "7.5 / 2" -> "3.75")', () => {
    assert.equal(formatNumber(7.5 / 2), '3.75');
  });

  it('usa sempre "." como separador decimal', () => {
    assert.equal(DECIMAL_SEPARATOR, '.');
    assert.ok(!formatNumber(3.75).includes(','));
  });

  it('atenua ruído de vírgula flutuante sem esconder o valor', () => {
    assert.equal(formatNumber(0.1 + 0.2), '0.3');
  });

  it('mantém precisão útil em dízimas', () => {
    assert.equal(formatNumber(1 / 3), '0.333333333333');
  });

  it('normaliza zero negativo para "0"', () => {
    assert.equal(formatNumber(-0), '0');
  });

  it('rejeita valores não finitos ou de tipo errado (nunca imprime NaN/Infinity)', () => {
    assert.throws(() => formatNumber(Number.NaN), TypeError);
    assert.throws(() => formatNumber(Number.POSITIVE_INFINITY), TypeError);
    assert.throws(() => formatNumber('5'), TypeError);
  });
});
