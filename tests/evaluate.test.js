import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ExpressionError, evaluate, formatResult } from '../src/calculator/evaluate.js';

describe('evaluate', () => {
  it('resolve operações básicas', () => {
    assert.equal(evaluate('2+3'), 5);
    assert.equal(evaluate('10 - 4'), 6);
    assert.equal(evaluate('3*4'), 12);
    assert.equal(evaluate('9/2'), 4.5);
  });

  it('respeita a precedência dos operadores', () => {
    assert.equal(evaluate('2 + 3 * 4'), 14);
    assert.equal(evaluate('10 - 2 - 3'), 5);
    assert.equal(evaluate('2 * 3 + 4 * 5'), 26);
  });

  it('respeita parênteses', () => {
    assert.equal(evaluate('(2 + 3) * 4'), 20);
    assert.equal(evaluate('2 * (3 + (4 - 1))'), 12);
  });

  it('suporta decimais e operadores unários', () => {
    assert.equal(evaluate('0.5 * 4'), 2);
    assert.equal(evaluate('.5 + .5'), 1);
    assert.equal(evaluate('-3 + 5'), 2);
    assert.equal(evaluate('2 * -3'), -6);
    assert.equal(evaluate('(2 + 3) * -1'), -5);
  });

  it('aceita os símbolos de teclado × ÷ −', () => {
    assert.equal(evaluate('2 × 3'), 6);
    assert.equal(evaluate('6 ÷ 3'), 2);
    assert.equal(evaluate('5 − 3'), 2);
  });

  it('rejeita divisão por zero', () => {
    assert.throws(
      () => evaluate('4 / 0'),
      (error) => error instanceof ExpressionError && error.code === 'DIVISION_BY_ZERO',
    );
  });

  it('rejeita expressões vazias ou não textuais', () => {
    assert.throws(
      () => evaluate('   '),
      (error) => error instanceof ExpressionError && error.code === 'EXPRESSION_EMPTY',
    );
    assert.throws(
      () => evaluate(null),
      (error) => error instanceof ExpressionError && error.code === 'EXPRESSION_INVALID',
    );
  });

  it('rejeita sintaxe inválida', () => {
    for (const expression of ['1 +', '* 2', '(1 + 2', '1 + 2)', '2 3', '1 $ 2', '1..2', '+']) {
      assert.throws(
        () => evaluate(expression),
        (error) => error instanceof ExpressionError && error.code === 'SYNTAX_INVALID',
        `esperava erro de sintaxe para: ${expression}`,
      );
    }
  });

  it('rejeita expressões acima do limite de caracteres', () => {
    assert.throws(
      () => evaluate('1+'.repeat(120)),
      (error) => error instanceof ExpressionError && error.code === 'EXPRESSION_TOO_LONG',
    );
  });
});

describe('formatResult', () => {
  it('remove ruído de vírgula flutuante', () => {
    assert.equal(formatResult(0.1 + 0.2), '0.3');
    assert.equal(formatResult(1 / 3), '0.333333333333');
  });

  it('normaliza zero negativo', () => {
    assert.equal(formatResult(-0), '0');
  });

  it('rejeita valores não finitos', () => {
    assert.throws(() => formatResult(Number.POSITIVE_INFINITY), ExpressionError);
    assert.throws(() => formatResult(Number.NaN), ExpressionError);
  });
});
