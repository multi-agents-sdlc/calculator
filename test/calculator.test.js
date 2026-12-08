import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DomainError,
  add,
  divide,
  formatNumber,
  multiply,
  parseOperand,
  power,
  squareRoot,
  subtract,
} from '../src/calculator.js';

test('parseOperand aceita inteiros, decimais, negativos e notação científica', () => {
  assert.deepEqual(parseOperand('7'), { ok: true, value: 7 });
  assert.deepEqual(parseOperand('  -2.5  '), { ok: true, value: -2.5 });
  assert.deepEqual(parseOperand('1,25'), { ok: true, value: 1.25 });
  assert.deepEqual(parseOperand('1e3'), { ok: true, value: 1000 });
});

test('parseOperand rejeita entradas vazias e não numéricas', () => {
  for (const input of ['', '   ', 'abc', '1,2,3', 'NaN', 'Infinity', '1x']) {
    const parsed = parseOperand(input);
    assert.equal(parsed.ok, false, `esperava erro para "${input}"`);
    assert.equal(typeof parsed.message, 'string');
    assert.ok(parsed.message.length > 0);
  }
});

test('formatNumber remove ruído de vírgula flutuante', () => {
  assert.equal(formatNumber(3), '3');
  assert.equal(formatNumber(0.1 + 0.2), '0.3');
  assert.equal(formatNumber(-0), '0');
  assert.equal(formatNumber(1 / 3), '0.333333333333');
});

test('operações aritméticas devolvem o resultado esperado', () => {
  assert.equal(add(2, 3), 5);
  assert.equal(subtract(10, 4), 6);
  assert.equal(multiply(6, 7), 42);
  assert.equal(divide(9, 3), 3);
  assert.equal(power(2, 10), 1024);
  assert.equal(squareRoot(81), 9);
});

test('divisão por zero lança erro de domínio específico', () => {
  assert.throws(() => divide(1, 0), (error) => {
    assert.ok(error instanceof DomainError);
    assert.equal(error.code, 'DIVISION_BY_ZERO');
    assert.match(error.message, /dividir por zero/i);
    return true;
  });
});

test('raiz quadrada de negativo e potência não finita lançam erro de domínio', () => {
  assert.throws(() => squareRoot(-1), DomainError);
  assert.throws(() => power(0, -1), (error) => {
    assert.ok(error instanceof DomainError);
    assert.equal(error.code, 'NON_FINITE_RESULT');
    return true;
  });
});
