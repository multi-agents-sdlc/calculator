import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateExpression } from '../src/domain/evaluator.js';
import { DivisionByZeroError, InvalidExpressionError } from '../src/domain/errors.js';

test('avalia expressões aritméticas simples', () => {
  assert.equal(evaluateExpression('2+3'), '5');
  assert.equal(evaluateExpression('2 + 3'), '5');
  assert.equal(evaluateExpression('10-4'), '6');
  assert.equal(evaluateExpression('7*6'), '42');
  assert.equal(evaluateExpression('10/4'), '2.5');
});

test('respeita precedência de operadores e parênteses', () => {
  assert.equal(evaluateExpression('2+3*4'), '14');
  assert.equal(evaluateExpression('(2+3)*4'), '20');
  assert.equal(evaluateExpression('-(2+3)'), '-5');
  assert.equal(evaluateExpression('2*(3+(4-1))'), '12');
});

test('normaliza ruído de vírgula flutuante', () => {
  assert.equal(evaluateExpression('0.1+0.2'), '0.3');
  assert.equal(evaluateExpression('1/3'), '0.333333333333');
  assert.equal(evaluateExpression('-0'), '0');
});

test('divisão por zero é um erro de domínio', () => {
  assert.throws(() => evaluateExpression('5/0'), DivisionByZeroError);
  assert.throws(() => evaluateExpression('5/(2-2)'), DivisionByZeroError);
});

test('sintaxe inválida é um erro de domínio', () => {
  for (const expression of ['', '   ', '2+', '*3', '(2+3', '2 3', 'abc', '2$3', '()']) {
    assert.throws(() => evaluateExpression(expression), InvalidExpressionError, `devia falhar: "${expression}"`);
  }
});
