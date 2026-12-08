import test from 'node:test';
import assert from 'node:assert/strict';

import { EvaluationError, evaluateExpression } from '../src/evaluator.js';

test('avalia expressões aritméticas simples', () => {
  assert.equal(evaluateExpression('2+3'), '5');
  assert.equal(evaluateExpression('7 * 6'), '42');
  assert.equal(evaluateExpression('10/4'), '2.5');
  assert.equal(evaluateExpression('(1+2)*3'), '9');
  assert.equal(evaluateExpression('-4+10'), '6');
});

test('rejeita sintaxe inválida com mensagem estável', () => {
  for (const source of ['', '2+', 'abc', '2 3', '((1+2)']) {
    assert.throws(
      () => evaluateExpression(source),
      (error) => error instanceof EvaluationError && error.message === 'Erro: expressão inválida.',
      `esperava erro de sintaxe para ${JSON.stringify(source)}`,
    );
  }
});

test('rejeita divisão por zero com mensagem estável', () => {
  assert.throws(
    () => evaluateExpression('1/0'),
    (error) => error instanceof EvaluationError && error.message === 'Erro: divisão por zero.',
  );
});
