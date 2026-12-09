import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { ERROR_CODES } from '../src/domain/errors.js';
import { add, calculate, divide, multiply, subtract } from '../src/domain/operations.js';

describe('operacoes: adicao', () => {
  test('soma inteiros', () => {
    assert.equal(add(2, 3), 5);
  });

  test('soma decimais', () => {
    assert.equal(add(1.5, 2.25), 3.75);
  });

  test('soma negativos', () => {
    assert.equal(add(-5, 2), -3);
  });
});

describe('operacoes: subtracao', () => {
  test('subtrai inteiros', () => {
    assert.equal(subtract(10, 4), 6);
  });

  test('subtrai decimais', () => {
    assert.equal(subtract(0.5, 0.25), 0.25);
  });

  test('subtrai negativos', () => {
    assert.equal(subtract(-5, 2), -7);
  });
});

describe('operacoes: multiplicacao', () => {
  test('multiplica inteiros', () => {
    assert.equal(multiply(6, 7), 42);
  });

  test('multiplica decimal por inteiro', () => {
    assert.equal(multiply(2.5, 4), 10);
  });

  test('multiplica com negativo', () => {
    assert.equal(multiply(-3, 4), -12);
  });
});

describe('operacoes: divisao', () => {
  test('divide inteiros exatos', () => {
    assert.deepEqual(divide(9, 3), { ok: true, value: 3 });
  });

  test('divide decimais sem arredondar para inteiro', () => {
    assert.deepEqual(divide(7.5, 2), { ok: true, value: 3.75 });
  });

  test('divide com negativo', () => {
    assert.deepEqual(divide(-6, 4), { ok: true, value: -1.5 });
  });

  test('devolve erro de dominio (e nao um valor) na divisao por zero', () => {
    const result = divide(5, 0);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, ERROR_CODES.DIVISION_BY_ZERO);
    assert.equal('value' in result, false);
  });

  test('trata divisor zero negativo como divisao por zero', () => {
    const result = divide(5, -0);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, ERROR_CODES.DIVISION_BY_ZERO);
  });
});

describe('calculate: despacho por operador', () => {
  const cases = [
    { expression: { left: 2, operator: '+', right: 3 }, expected: 5 },
    { expression: { left: 10, operator: '-', right: 4 }, expected: 6 },
    { expression: { left: 6, operator: '*', right: 7 }, expected: 42 },
    { expression: { left: 9, operator: '/', right: 3 }, expected: 3 },
    { expression: { left: 7.5, operator: '/', right: 2 }, expected: 3.75 },
    { expression: { left: -5, operator: '+', right: 2 }, expected: -3 },
  ];

  for (const { expression, expected } of cases) {
    test(`${expression.left} ${expression.operator} ${expression.right} = ${expected}`, () => {
      assert.deepEqual(calculate(expression), { ok: true, value: expected });
    });
  }

  test('devolve erro para operador desconhecido', () => {
    const result = calculate({ left: 5, operator: '^', right: 2 });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, ERROR_CODES.UNKNOWN_OPERATOR);
  });

  test('devolve erro para expressao malformada', () => {
    for (const expression of [undefined, null, {}, { left: 1, operator: '+' }, '2 + 3']) {
      const result = calculate(expression);

      assert.equal(result.ok, false, `esperava erro para ${JSON.stringify(expression)}`);
      assert.equal(result.error.code, ERROR_CODES.INVALID_FORMAT);
    }
  });

  test('devolve erro para operandos nao finitos', () => {
    for (const expression of [
      { left: Number.NaN, operator: '+', right: 2 },
      { left: 2, operator: '*', right: Number.POSITIVE_INFINITY },
    ]) {
      const result = calculate(expression);

      assert.equal(result.ok, false);
      assert.equal(result.error.code, ERROR_CODES.INVALID_NUMBER);
    }
  });
});
