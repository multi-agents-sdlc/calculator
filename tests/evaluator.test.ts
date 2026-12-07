import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ExpressionError, evaluateExpression } from '../src/domain/evaluator.js';
import { formatResult } from '../src/domain/format.js';

describe('evaluateExpression', () => {
  it('resolve operações com precedência e parênteses', () => {
    assert.equal(evaluateExpression('2 + 3 * 4'), 14);
    assert.equal(evaluateExpression('(2 + 3) * 4'), 20);
    assert.equal(evaluateExpression('-(2 + 3)'), -5);
  });

  it('resolve valores decimais', () => {
    assert.equal(evaluateExpression('1 / 4'), 0.25);
    assert.equal(evaluateExpression('7 / 2'), 3.5);
  });

  it('sinaliza erro de sintaxe sem terminar a sessão', () => {
    assert.throws(() => evaluateExpression('2 +'), ExpressionError);
    assert.throws(() => evaluateExpression('(2 + 3'), ExpressionError);
    assert.throws(() => evaluateExpression('history'), ExpressionError);
  });

  it('sinaliza divisão por zero', () => {
    assert.throws(() => evaluateExpression('1 / 0'), ExpressionError);
  });
});

describe('formatResult', () => {
  it('apresenta inteiros sem casas decimais e decimais com casas significativas', () => {
    assert.equal(formatResult(4), '4');
    assert.equal(formatResult(3.5), '3.5');
    assert.equal(formatResult(0.25), '0.25');
  });

  it('normaliza ruído de vírgula flutuante e zero negativo', () => {
    assert.equal(formatResult(0.1 + 0.2), '0.3');
    assert.equal(formatResult(-0), '0');
  });
});
