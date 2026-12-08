import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { evaluateExpression, MAX_NESTING_DEPTH } from '../../src/domain/expression.js';
import { createCalculation } from '../../src/domain/calculation.js';
import {
  DivisionByZeroError,
  InvalidExpressionError,
  ValidationError,
} from '../../src/domain/errors.js';

describe('evaluateExpression', () => {
  test('resolve operações básicas respeitando a precedência', () => {
    assert.equal(evaluateExpression('1+2').result, 3);
    assert.equal(evaluateExpression('2 + 3 * 4').result, 14);
    assert.equal(evaluateExpression('(2 + 3) * 4').result, 20);
    assert.equal(evaluateExpression('10 / 4').result, 2.5);
    assert.equal(evaluateExpression('10 % 4').result, 2);
    assert.equal(evaluateExpression('2 * -3').result, -6);
    assert.equal(evaluateExpression('-5 + 3').result, -2);
  });

  test('aceita decimais, espaços e parênteses aninhados', () => {
    assert.equal(evaluateExpression('  0.5 * 4  ').result, 2);
    assert.equal(evaluateExpression('.5 + .25').result, 0.75);
    assert.equal(evaluateExpression('((1 + 2) * (3 + 1)) - 4').result, 8);
  });

  test('normaliza o ruído de vírgula flutuante', () => {
    assert.equal(evaluateExpression('0.1 + 0.2').result, 0.3);
    assert.equal(evaluateExpression('1 / 3').result, 0.333333333333);
  });

  test('devolve a expressão normalizada sem espaços nas extremidades', () => {
    assert.deepEqual(evaluateExpression('  7 * 6  '), { expression: '7 * 6', result: 42 });
  });

  test('rejeita divisão por zero, inclusive quando o divisor resulta de uma subexpressão', () => {
    assert.throws(() => evaluateExpression('1/0'), DivisionByZeroError);
    assert.throws(() => evaluateExpression('1/(2-2)'), DivisionByZeroError);
    assert.throws(() => evaluateExpression('5 % 0'), DivisionByZeroError);
  });

  test('rejeita sintaxe inválida', () => {
    assert.throws(() => evaluateExpression('1+'), InvalidExpressionError);
    assert.throws(() => evaluateExpression('(1+2'), InvalidExpressionError);
    assert.throws(() => evaluateExpression('1+2)'), InvalidExpressionError);
    assert.throws(() => evaluateExpression('1..2'), InvalidExpressionError);
    assert.throws(() => evaluateExpression('2^3'), InvalidExpressionError);
    assert.throws(() => evaluateExpression('abc'), InvalidExpressionError);
    assert.throws(() => evaluateExpression(')'), InvalidExpressionError);
  });

  test('rejeita expressões que excedem o aninhamento permitido', () => {
    const deep = `${'('.repeat(MAX_NESTING_DEPTH + 1)}1${')'.repeat(MAX_NESTING_DEPTH + 1)}`;
    assert.throws(() => evaluateExpression(deep), InvalidExpressionError);
  });

  test('rejeita resultados não finitos', () => {
    const overflow = `${'9'.repeat(120)}*${'9'.repeat(120)}`;
    assert.throws(() => evaluateExpression(overflow), InvalidExpressionError);
  });

  test('valida o input na fronteira do domínio', () => {
    assert.throws(() => evaluateExpression(''), ValidationError);
    assert.throws(() => evaluateExpression('   '), ValidationError);
    assert.throws(() => evaluateExpression('1+'.repeat(200)), ValidationError);
    assert.throws(() => evaluateExpression(42), ValidationError);
    assert.throws(() => evaluateExpression(null), ValidationError);
  });
});

describe('createCalculation', () => {
  const valid = {
    id: 'calc-1',
    expression: '1+1',
    result: 2,
    createdAt: '2024-05-01T10:00:00.000Z',
  };

  test('cria um registo imutável com a expressão normalizada', () => {
    const calculation = createCalculation({ ...valid, expression: '  1+1 ' });

    assert.equal(calculation.expression, '1+1');
    assert.ok(Object.isFrozen(calculation));
  });

  test('protege os invariantes do registo', () => {
    assert.throws(() => createCalculation({ ...valid, id: '' }), ValidationError);
    assert.throws(() => createCalculation({ ...valid, expression: ' ' }), ValidationError);
    assert.throws(() => createCalculation({ ...valid, result: Number.NaN }), ValidationError);
    assert.throws(() => createCalculation({ ...valid, result: '2' }), ValidationError);
    assert.throws(() => createCalculation({ ...valid, createdAt: 'ontem' }), ValidationError);
  });
});
