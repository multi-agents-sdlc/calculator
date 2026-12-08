import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CalculatorError,
  ERROR_CODES,
  MAX_DECIMAL_PLACES,
  formatDecimal,
  parseDecimal,
  quantize,
  toCanonicalString,
  toPlainString,
} from '../src/index.js';

test('remove zeros à direita supérfluos', () => {
  assert.equal(formatDecimal('2.50'), '2,5');
  assert.equal(formatDecimal('2,500'), '2,5');
  assert.equal(formatDecimal('0.100'), '0,1');
  assert.equal(formatDecimal('-2,50'), '-2,5');
});

test('parte fracionária nula não mostra casas decimais', () => {
  assert.equal(formatDecimal('2.0'), '2');
  assert.equal(formatDecimal('2,00'), '2');
  assert.equal(formatDecimal(10), '10');
  assert.equal(formatDecimal(2.5 - 0.5), '2');
});

test('sinal negativo é preservado sem zeros à esquerda', () => {
  assert.equal(formatDecimal('-0.5'), '-0,5');
  assert.equal(formatDecimal('-0,05'), '-0,05');
  assert.equal(formatDecimal('-.5'), '-0,5');
  assert.equal(formatDecimal('-7'), '-7');
});

test('zero negativo é apresentado como 0', () => {
  assert.equal(formatDecimal('-0'), '0');
  assert.equal(formatDecimal('-0,000'), '0');
  assert.equal(formatDecimal(-0), '0');
});

test('separador decimal é configurável', () => {
  assert.equal(formatDecimal('3.75', { decimalSeparator: '.' }), '3.75');
  assert.equal(formatDecimal('3.75'), '3,75');
});

test('arredondamento usa a precisão decimal definida', () => {
  assert.equal(formatDecimal('0.3333333333333333'), '0,333333333333');
  assert.equal(formatDecimal('1.9999999999999', { maxDecimalPlaces: 2 }), '2');
  assert.equal(formatDecimal('-1.005', { maxDecimalPlaces: 2 }), '-1,01');
  assert.equal(MAX_DECIMAL_PLACES, 12);
});

test('parseDecimal aceita vírgula, ponto e expoente', () => {
  assert.equal(toCanonicalString(parseDecimal('1,5')), '1.5');
  assert.equal(toCanonicalString(parseDecimal('1.5')), '1.5');
  assert.equal(toCanonicalString(parseDecimal('1e-7')), '0.0000001');
  assert.equal(toCanonicalString(parseDecimal('1,25e2')), '125');
  assert.equal(toCanonicalString(parseDecimal('.5')), '0.5');
  assert.equal(toCanonicalString(parseDecimal('+7')), '7');
});

test('parseDecimal normaliza zeros supérfluos na origem', () => {
  const decimal = parseDecimal('002.500');

  assert.equal(decimal.scale, 1);
  assert.equal(toPlainString(decimal, '.'), '2.5');
});

test('parseDecimal rejeita entradas inválidas com código identificável', () => {
  for (const invalid of ['', ' ', 'abc', '1.2.3', '1,2,3', '12,', '1e', 'NaN', 'null']) {
    assert.throws(
      () => parseDecimal(invalid),
      (error) => error instanceof CalculatorError && error.code === ERROR_CODES.INVALID_OPERAND,
      `deveria rejeitar ${JSON.stringify(invalid)}`,
    );
  }
});

test('quantize devolve o próprio valor quando já está na precisão', () => {
  const decimal = parseDecimal('2.5');

  assert.equal(quantize(decimal, 12), decimal);
  assert.equal(toPlainString(quantize(parseDecimal('2.505'), 2), '.'), '2.51');
});

test('formatDecimal aceita o decimal já normalizado', () => {
  assert.equal(formatDecimal(parseDecimal('2.50')), '2,5');
});
