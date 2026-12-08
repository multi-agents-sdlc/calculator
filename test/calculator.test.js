import assert from 'node:assert/strict';
import test from 'node:test';

import { calculate, formatResult } from '../src/calculator.js';
import { ERROR_CODES, ValidationError } from '../src/errors.js';

test('operações válidas mantêm o comportamento esperado (sem regressões)', () => {
  assert.equal(calculate(2, '+', 3), 5);
  assert.equal(calculate(7, '-', 10), -3);
  assert.equal(calculate(6, '*', 7), 42);
  assert.equal(calculate(7, '/', 2), 3.5);
  assert.equal(calculate(-4, '/', 2), -2);
  assert.equal(calculate(0, '*', 5), 0);
});

test('divisão por zero é comunicada sem propagar exceção não tratada', () => {
  try {
    calculate(8, '/', 0);
    assert.fail('esperava erro de divisão por zero');
  } catch (error) {
    assert.ok(error instanceof ValidationError);
    assert.equal(error.code, ERROR_CODES.DIVISION_BY_ZERO);
    assert.match(error.message, /não é possível dividir por zero/i);
    assert.doesNotMatch(error.message, /Infinity|NaN|RangeError|stack/i);
  }
});

test('divisão por zero negativo também é rejeitada', () => {
  assert.throws(() => calculate(8, '/', -0), (error) => {
    assert.equal(error.code, ERROR_CODES.DIVISION_BY_ZERO);
    return true;
  });
});

test('calculate recusa operador fora do catálogo', () => {
  assert.throws(() => calculate(1, '%', 2), (error) => {
    assert.equal(error.code, ERROR_CODES.OPERATOR_INVALID);
    assert.match(error.message, /Operador "%" inválido/);
    return true;
  });
});

test('resultados não representáveis são convertidos em erro amigável', () => {
  assert.throws(() => calculate(1e308, '*', 1e308), (error) => {
    assert.equal(error.code, ERROR_CODES.RESULT_NOT_REPRESENTABLE);
    assert.doesNotMatch(error.message, /Infinity/);
    return true;
  });
});

test('formatResult apresenta inteiros e remove ruído binário', () => {
  assert.equal(formatResult(5), '5');
  assert.equal(formatResult(3.5), '3.5');
  assert.equal(formatResult(0.1 + 0.2), '0.3');
  assert.equal(formatResult(-2), '-2');
});
