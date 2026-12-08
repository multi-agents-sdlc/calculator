import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CalculationError, evaluateExpression } from '../src/calculator/evaluator.js';
import { formatResult } from '../src/calculator/format.js';

describe('evaluateExpression', () => {
  it('respeita a precedência de operadores e parênteses', () => {
    assert.equal(evaluateExpression('1 + 2 * 3'), 7);
    assert.equal(evaluateExpression('(1 + 2) * 3'), 9);
    assert.equal(evaluateExpression('10 / 4'), 2.5);
    assert.equal(evaluateExpression('-3 + 1'), -2);
  });

  it('rejeita divisão por zero com erro de domínio', () => {
    assert.throws(() => evaluateExpression('1 / 0'), (error) => {
      assert.ok(error instanceof CalculationError);
      assert.equal(error.code, 'DIVISION_BY_ZERO');
      return true;
    });
  });

  it('rejeita expressões vazias e inválidas', () => {
    assert.throws(() => evaluateExpression('   '), CalculationError);
    assert.throws(() => evaluateExpression('1 +'), CalculationError);
    assert.throws(() => evaluateExpression('(1 + 2'), CalculationError);
    assert.throws(() => evaluateExpression('2 $ 3'), CalculationError);
  });
});

describe('formatResult', () => {
  it('apresenta inteiros sem casas decimais e decimais quando aplicável', () => {
    assert.equal(formatResult(3), '3');
    assert.equal(formatResult(2.5), '2.5');
    assert.equal(formatResult(-0), '0');
  });

  it('estabiliza ruído de vírgula flutuante', () => {
    assert.equal(formatResult(0.1 + 0.2), '0.3');
  });
});
