import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_EXPRESSION_LENGTH,
  createCalculation,
  evaluateExpression,
} from '../../src/domain/calculation.js';
import { ValidationError } from '../../src/domain/errors.js';

test('respeita a precedência de operadores', () => {
  assert.equal(evaluateExpression('2 + 3 * 4'), 14);
  assert.equal(evaluateExpression('(2 + 3) * 4'), 20);
  assert.equal(evaluateExpression('10 - 2 - 3'), 5);
  assert.equal(evaluateExpression('100 / 4 / 5'), 5);
  assert.equal(evaluateExpression('10 % 4'), 2);
});

test('suporta números decimais e sinais unários', () => {
  assert.equal(evaluateExpression('-5 + 2'), -3);
  assert.equal(evaluateExpression('+7'), 7);
  assert.equal(evaluateExpression('1.5 * 2'), 3);
  assert.equal(evaluateExpression('.5 + .5'), 1);
  assert.equal(evaluateExpression('-(2 + 3)'), -5);
});

test('normaliza ruído de vírgula flutuante', () => {
  assert.equal(evaluateExpression('0.1 + 0.2'), 0.3);
  assert.equal(Object.is(evaluateExpression('0 - 0'), 0), true);
});

test('rejeita divisão e módulo por zero', () => {
  assert.throws(() => evaluateExpression('1 / 0'), (error) => {
    assert.ok(error instanceof ValidationError);
    assert.equal(error.code, 'division_by_zero');
    return true;
  });

  assert.throws(() => evaluateExpression('5 % 0'), (error) => {
    assert.ok(error instanceof ValidationError);
    assert.equal(error.code, 'modulo_by_zero');
    return true;
  });
});

test('rejeita expressões vazias, longas ou com caracteres não suportados', () => {
  assert.throws(() => evaluateExpression('   '), { code: 'empty_expression' });
  assert.throws(() => evaluateExpression('2 ^ 3'), { code: 'unsupported_character' });
  assert.throws(() => evaluateExpression('x + 1'), { code: 'unsupported_character' });
  assert.throws(
    () => evaluateExpression('1 + '.repeat(MAX_EXPRESSION_LENGTH)),
    { code: 'expression_too_long' },
  );
  assert.throws(() => evaluateExpression(42), { code: 'expression_required' });
});

test('rejeita expressões incompletas ou mal formadas', () => {
  assert.throws(() => evaluateExpression('(1 + 2'), { code: 'unexpected_end' });
  assert.throws(() => evaluateExpression('1 + 2)'), { code: 'unexpected_token' });
  assert.throws(() => evaluateExpression('* 5'), { code: 'unexpected_token' });
  assert.throws(() => evaluateExpression('1 . . 2'), { code: 'invalid_number' });
});

test('rejeita resultados fora do intervalo suportado', () => {
  assert.throws(() => evaluateExpression('999999999999999 * 999999'), {
    code: 'result_out_of_range',
  });
});

test('createCalculation valida e congela a entidade', () => {
  const calculation = createCalculation({
    id: 'calc-1',
    userId: 'user-1',
    expression: '  2 + 2  ',
    result: 4,
    createdAt: '2024-05-01T10:00:00.000Z',
  });

  assert.deepEqual(calculation, {
    id: 'calc-1',
    userId: 'user-1',
    expression: '2 + 2',
    result: 4,
    createdAt: '2024-05-01T10:00:00.000Z',
  });
  assert.equal(Object.isFrozen(calculation), true);
  assert.throws(
    () =>
      createCalculation({
        id: 'calc-1',
        userId: 'user-1',
        expression: '2 + 2',
        result: 4,
        createdAt: 'not-a-date',
      }),
    { code: 'invalid_timestamp' },
  );
});
