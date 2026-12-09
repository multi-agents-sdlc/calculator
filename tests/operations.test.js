import assert from 'node:assert/strict';
import test, { describe } from 'node:test';

import { DivisionByZeroError } from '../src/errors.js';
import { applyOperator, isOperator, OPERATORS } from '../src/operations.js';

describe('operações aritméticas', () => {
  test('adição', () => {
    assert.equal(applyOperator('+', 2, 3), 5);
  });

  test('subtração', () => {
    assert.equal(applyOperator('-', 10, 4), 6);
  });

  test('multiplicação', () => {
    assert.equal(applyOperator('*', 6, 7), 42);
  });

  test('divisão', () => {
    assert.equal(applyOperator('/', 9, 3), 3);
  });

  test('divisão com resultado decimal não é arredondada', () => {
    assert.equal(applyOperator('/', 7.5, 2), 3.75);
  });

  test('operandos negativos', () => {
    assert.equal(applyOperator('+', -5, 2), -3);
    assert.equal(applyOperator('*', -3, -4), 12);
  });

  test('divisão por zero lança erro de domínio', () => {
    assert.throws(() => applyOperator('/', 5, 0), DivisionByZeroError);
    assert.throws(() => applyOperator('/', 0, 0), DivisionByZeroError);
  });

  test('divisão por zero produz mensagem explícita', () => {
    assert.throws(
      () => applyOperator('/', 5, 0),
      (error) => error instanceof DivisionByZeroError && /divisão por zero não é permitida/.test(error.message),
    );
  });

  test('operadores suportados', () => {
    assert.deepEqual([...OPERATORS], ['+', '-', '*', '/']);
    for (const operator of OPERATORS) {
      assert.equal(isOperator(operator), true);
    }
    assert.equal(isOperator('^'), false);
  });

  test('operador não suportado em applyOperator é erro de programação', () => {
    assert.throws(() => applyOperator('^', 2, 3), /operador não suportado/);
  });
});
