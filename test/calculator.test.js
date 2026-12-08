import assert from 'node:assert/strict';
import test from 'node:test';

import { DomainError } from '../src/errors.js';
import { OPERATIONS, formatNumber } from '../src/calculator.js';

test('expõe as quatro operações com metadados de menu', () => {
  assert.deepEqual(
    OPERATIONS.map((operation) => operation.id),
    ['add', 'subtract', 'multiply', 'divide'],
  );

  for (const operation of OPERATIONS) {
    assert.equal(typeof operation.label, 'string');
    assert.equal(operation.operands.length, 2);
    assert.equal(typeof operation.calculate, 'function');
  }
});

test('calcula as operações aritméticas', () => {
  const [add, subtract, multiply, divide] = OPERATIONS;

  assert.equal(add.calculate(2, 3), 5);
  assert.equal(subtract.calculate(5, 1), 4);
  assert.equal(multiply.calculate(2.5, 4), 10);
  assert.equal(divide.calculate(8, 2), 4);
});

test('divisão por zero lança DomainError de domínio', () => {
  const divide = OPERATIONS.find((operation) => operation.id === 'divide');
  assert.ok(divide);
  assert.throws(() => divide.calculate(1, 0), DomainError);
  assert.throws(() => divide.calculate(1, 0), /dividir por zero/);
});

test('formatNumber remove ruído de vírgula flutuante', () => {
  assert.equal(formatNumber(0.1 + 0.2), '0.3');
  assert.equal(formatNumber(5), '5');
  assert.equal(formatNumber(-2.5), '-2.5');
});
